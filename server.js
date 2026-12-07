const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const PORT = Number(process.env.PORT) || 4173;
const ROOT = __dirname;
const DB_PATH = path.join(ROOT, "db.json");
const SESSION_COOKIE = "ticodev_sid";
const MAX_BODY_BYTES = 5 * 1024 * 1024; // 5 MB

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon"
};

// ---------- Seguridad de contraseñas y sesiones ----------
function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return { salt, hash: derived };
}

function verifyPassword(password, salt, expectedHash) {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHash, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

const sessions = new Map(); // sid -> { userId, expiresAt }

function createSession(userId) {
  const sid = crypto.randomBytes(32).toString("hex");
  sessions.set(sid, { userId, expiresAt: Date.now() + 24 * 60 * 60 * 1000 });
  return sid;
}

function parseCookies(req) {
  const raw = req.headers.cookie || "";
  const out = {};
  for (const part of raw.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    out[key] = val;
  }
  return out;
}

function setSessionCookie(res, sid) {
  res.setHeader(
    "Set-Cookie",
    `${SESSION_COOKIE}=${encodeURIComponent(sid)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=86400`
  );
}

function clearSessionCookie(res) {
  res.setHeader(
    "Set-Cookie",
    `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`
  );
}

// ---------- Base de datos JSON local ----------
function buildInitialDb() {
  const camilaCred = hashPassword("PuraVida2026!");
  const arenalCred = hashPassword("ArenalCR2026!");

  const users = [
    {
      id: "usr-dev-camila",
      name: "Camila Quesada",
      email: "camila@ticodev.cr",
      role: "dev",
      province: "Cartago",
      companyName: "",
      salt: camilaCred.salt,
      passwordHash: camilaCred.hash,
      createdAt: new Date().toISOString()
    },
    {
      id: "usr-comp-arenal",
      name: "Equipo Talento Arenal",
      email: "talento@arenalcloud.cr",
      role: "company",
      province: "Heredia",
      companyName: "Arenal Cloud Labs",
      salt: arenalCred.salt,
      passwordHash: arenalCred.hash,
      createdAt: new Date().toISOString()
    }
  ];

  // Cargar datos iniciales de data.js evaluando TICODEV_SEED en objeto simulado
  const sandbox = { window: {} };
  const dataJs = fs.readFileSync(path.join(ROOT, "data.js"), "utf8");
  const vm = require("node:vm");
  vm.runInNewContext(dataJs, sandbox);
  const seed = sandbox.window.TICODEV_SEED;

  const jobs = seed.jobs.map((j) => ({
    ...j,
    companyUserId: j.company === "Arenal Cloud Labs" ? "usr-comp-arenal" : null
  }));

  const demos = seed.demos.map((d) => ({
    ...d,
    userId: d.id === "demo-seed-1" ? "usr-dev-camila" : "usr-dev-seed",
    boostedBy: []
  }));

  const applications = seed.applications.map((a) => ({
    ...a,
    userId: "usr-dev-camila"
  }));

  return { users, jobs, demos, applications };
}

function loadDb() {
  if (!fs.existsSync(DB_PATH)) {
    const initial = buildInitialDb();
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), "utf8");
    return initial;
  }
  return JSON.parse(fs.readFileSync(DB_PATH, "utf8"));
}

function saveDb(db) {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf8");
}

let db = loadDb();

function publicUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    province: user.province,
    companyName: user.companyName || ""
  };
}

function getAuthenticatedUser(req) {
  const cookies = parseCookies(req);
  const sid = cookies[SESSION_COOKIE];
  if (!sid) return null;
  const sess = sessions.get(sid);
  if (!sess || sess.expiresAt < Date.now()) {
    sessions.delete(sid);
    return null;
  }
  return db.users.find((u) => u.id === sess.userId) || null;
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error("PAYLOAD_TOO_LARGE"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      try {
        const raw = Buffer.concat(chunks).toString("utf8");
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error("INVALID_JSON"));
      }
    });
    req.on("error", reject);
  });
}

function sendJson(res, status, payload) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });
  res.end(JSON.stringify(payload));
}

function getVisibleApplications(user) {
  if (!user) return [];
  if (user.role === "dev") {
    return db.applications.filter((a) => a.userId === user.id);
  }
  if (user.role === "company") {
    return db.applications.filter((a) => {
      const job = db.jobs.find((j) => j.id === a.jobId);
      return (job && job.companyUserId === user.id) || (user.companyName && a.company === user.companyName);
    });
  }
  return [];
}

function sanitizeDemoForPublic(demo, user) {
  const boostedBy = Array.isArray(demo.boostedBy) ? demo.boostedBy : [];
  return {
    id: demo.id,
    title: demo.title,
    author: demo.author,
    province: demo.province,
    stack: demo.stack,
    mode: demo.mode,
    boosts: demo.boosts || 0,
    boostedByMe: user ? boostedBy.includes(user.id) : false,
    code: demo.code,
    fileHtml: demo.fileHtml,
    fileMime: demo.fileMime,
    fileUrl: demo.fileUrl,
    liveUrl: demo.liveUrl,
    notes: demo.notes
  };
}

// ---------- Router API + Archivos Estáticos ----------
async function handleApi(req, res, urlPath) {
  const method = req.method || "GET";
  const user = getAuthenticatedUser(req);

  try {
    if (method === "GET" && urlPath === "/api/auth/me") {
      return sendJson(res, 200, { user: publicUser(user) });
    }

    if (method === "POST" && urlPath === "/api/auth/register") {
      const body = await readJsonBody(req);
      const name = String(body.name || "").trim();
      const email = String(body.email || "").trim().toLowerCase();
      const password = String(body.password || "");
      const role = body.role === "company" ? "company" : "dev";
      const province = String(body.province || "San José").trim();
      const companyName = String(body.companyName || "").trim();

      if (!name || !email || !email.includes("@")) {
        return sendJson(res, 400, { error: "Nombre y correo válido son obligatorios." });
      }
      if (password.length < 8) {
        return sendJson(res, 400, { error: "La contraseña debe tener al menos 8 caracteres." });
      }
      if (role === "company" && !companyName) {
        return sendJson(res, 400, { error: "Ingresa el nombre de tu empresa en Costa Rica." });
      }
      if (db.users.some((u) => u.email === email)) {
        return sendJson(res, 409, { error: "Ya existe una cuenta registrada con ese correo." });
      }

      const cred = hashPassword(password);
      const newUser = {
        id: `usr-${crypto.randomUUID()}`,
        name,
        email,
        role,
        province,
        companyName: role === "company" ? companyName : "",
        salt: cred.salt,
        passwordHash: cred.hash,
        createdAt: new Date().toISOString()
      };

      db.users.push(newUser);
      saveDb(db);

      const sid = createSession(newUser.id);
      setSessionCookie(res, sid);
      return sendJson(res, 201, { user: publicUser(newUser) });
    }

    if (method === "POST" && urlPath === "/api/auth/login") {
      const body = await readJsonBody(req);
      const email = String(body.email || "").trim().toLowerCase();
      const password = String(body.password || "");

      const found = db.users.find((u) => u.email === email);
      if (!found || !verifyPassword(password, found.salt, found.passwordHash)) {
        return sendJson(res, 401, { error: "Correo o contraseña incorrectos." });
      }

      const sid = createSession(found.id);
      setSessionCookie(res, sid);
      return sendJson(res, 200, { user: publicUser(found) });
    }

    if (method === "POST" && urlPath === "/api/auth/logout") {
      const cookies = parseCookies(req);
      if (cookies[SESSION_COOKIE]) sessions.delete(cookies[SESSION_COOKIE]);
      clearSessionCookie(res);
      return sendJson(res, 200, { ok: true });
    }

    if (method === "GET" && urlPath === "/api/data") {
      return sendJson(res, 200, {
        user: publicUser(user),
        jobs: db.jobs,
        demos: db.demos.map((d) => sanitizeDemoForPublic(d, user)),
        applications: getVisibleApplications(user)
      });
    }

    if (method === "POST" && urlPath === "/api/jobs") {
      if (!user) return sendJson(res, 401, { error: "Debes iniciar sesión para publicar vacantes." });
      if (user.role !== "company") {
        return sendJson(res, 403, { error: "Solo cuentas de Empresa Tech CR pueden publicar vacantes." });
      }

      const body = await readJsonBody(req);
      const title = String(body.title || "").trim();
      const province = String(body.province || user.province).trim();
      const level = String(body.level || "Senior").trim();
      const modality = String(body.modality || "Remoto CR").trim();
      const salary = String(body.salary || "").trim();
      const demoPrompt = String(body.demoPrompt || "").trim();
      const desc = String(body.desc || "").trim();
      const stack = Array.isArray(body.stack) ? body.stack.map((s) => String(s).trim()).filter(Boolean) : [];
      const company = String(body.company || user.companyName || user.name).trim();

      if (!title || !salary || !desc) {
        return sendJson(res, 400, { error: "Completa título, salario y descripción de la vacante." });
      }

      const newJob = {
        id: `job-cr-${Date.now()}`,
        company,
        companyUserId: user.id,
        province,
        locationDetail: `${province}, Costa Rica`,
        title,
        level,
        modality,
        salary,
        stack,
        demoPrompt: demoPrompt || "Sube un demo interactivo o enlace a tu código.",
        desc
      };

      db.jobs.unshift(newJob);
      saveDb(db);
      return sendJson(res, 201, { job: newJob });
    }

    if (method === "POST" && urlPath === "/api/demos") {
      if (!user) return sendJson(res, 401, { error: "Inicia sesión para subir tu demo." });
      const body = await readJsonBody(req);
      const demo = createDemoFromPayload(body, user);
      if (demo.error) return sendJson(res, 400, { error: demo.error });

      db.demos.unshift(demo.record);
      saveDb(db);
      return sendJson(res, 201, { demo: sanitizeDemoForPublic(demo.record, user) });
    }

    if (method === "POST" && urlPath === "/api/applications") {
      if (!user) return sendJson(res, 401, { error: "Inicia sesión como Programador CR para aplicar." });
      if (user.role !== "dev") {
        return sendJson(res, 403, { error: "Solo cuentas de Programador CR pueden postularse a vacantes." });
      }

      const body = await readJsonBody(req);
      const job = db.jobs.find((j) => j.id === body.jobId);
      if (!job) return sendJson(res, 404, { error: "La vacante seleccionada no existe." });

      const demoRes = createDemoFromPayload(body.demo || {}, user, body.devStack);
      if (demoRes.error) return sendJson(res, 400, { error: demoRes.error });

      db.demos.unshift(demoRes.record);

      const newApp = {
        id: `app-${Date.now()}`,
        userId: user.id,
        jobId: job.id,
        jobTitle: job.title,
        company: job.company,
        province: job.province,
        devName: user.name,
        devProvince: String(body.devProvince || user.province).trim(),
        devEmail: user.email,
        devGithub: String(body.devGithub || "").trim(),
        devStack: Array.isArray(body.devStack) ? body.devStack : [],
        stage: 1,
        demoId: demoRes.record.id,
        demoTitle: demoRes.record.title,
        notes: String(body.notes || "").trim(),
        feedback: "Postulación protegida y demo recibidos. En cola para revisión técnica.",
        updatedAt: "Recién enviado"
      };

      db.applications.unshift(newApp);
      saveDb(db);
      return sendJson(res, 201, {
        application: newApp,
        demo: sanitizeDemoForPublic(demoRes.record, user)
      });
    }

    const boostMatch = urlPath.match(/^\/api\/demos\/([^/]+)\/boost$/);
    if (method === "POST" && boostMatch) {
      if (!user) return sendJson(res, 401, { error: "Inicia sesión para dar Boosts a los demos." });
      const demo = db.demos.find((d) => d.id === boostMatch[1]);
      if (!demo) return sendJson(res, 404, { error: "Demo no encontrado." });

      demo.boostedBy = Array.isArray(demo.boostedBy) ? demo.boostedBy : [];
      const idx = demo.boostedBy.indexOf(user.id);
      if (idx >= 0) {
        demo.boostedBy.splice(idx, 1);
        demo.boosts = Math.max(0, (demo.boosts || 1) - 1);
      } else {
        demo.boostedBy.push(user.id);
        demo.boosts = (demo.boosts || 0) + 1;
      }
      saveDb(db);
      return sendJson(res, 200, { demo: sanitizeDemoForPublic(demo, user) });
    }

    const stageMatch = urlPath.match(/^\/api\/applications\/([^/]+)\/stage$/);
    if (method === "PATCH" && stageMatch) {
      if (!user) return sendJson(res, 401, { error: "Debes iniciar sesión." });
      if (user.role !== "company") {
        return sendJson(res, 403, { error: "Solo empresas autorizadas pueden avanzar etapas." });
      }

      const app = db.applications.find((a) => a.id === stageMatch[1]);
      if (!app) return sendJson(res, 404, { error: "Postulación no encontrada." });

      const job = db.jobs.find((j) => j.id === app.jobId);
      const ownsJob = (job && job.companyUserId === user.id) || (user.companyName && app.company === user.companyName);
      if (!ownsJob) {
        return sendJson(res, 403, { error: "No tienes permiso para modificar postulaciones de otra empresa." });
      }

      if (app.stage >= 4) {
        return sendJson(res, 400, { error: "El candidato ya alcanzó la etapa final." });
      }

      app.stage += 1;
      app.updatedAt = "Actualizado hace un instante";
      const stageFeedback = {
        2: "El equipo técnico revisó tu demo y lo aprobó para evaluación de arquitectura.",
        3: "¡Excelente código! Pasaste a Entrevista Técnica / Live Coding en Costa Rica.",
        4: "¡Felicidades Pura Vida! La empresa generó tu Oferta Formal."
      };
      app.feedback = stageFeedback[app.stage] || app.feedback;
      saveDb(db);
      return sendJson(res, 200, { application: app });
    }

    return sendJson(res, 404, { error: "Endpoint no encontrado." });
  } catch (err) {
    if (err.message === "PAYLOAD_TOO_LARGE") {
      return sendJson(res, 413, { error: "El archivo del demo supera el límite de 5 MB." });
    }
    if (err.message === "INVALID_JSON") {
      return sendJson(res, 400, { error: "Formato JSON inválido." });
    }
    return sendJson(res, 500, { error: "Error interno del servidor." });
  }
}

function createDemoFromPayload(payload, user, fallbackStack = []) {
  const title = String(payload.title || "").trim();
  const mode = ["file", "code", "link"].includes(payload.mode) ? payload.mode : "code";
  const notes = String(payload.notes || "").trim();
  const stack = Array.isArray(payload.stack) && payload.stack.length
    ? payload.stack
    : Array.isArray(fallbackStack) && fallbackStack.length
      ? fallbackStack
      : ["Costa Rica Dev"];

  if (!title) return { error: "El título del demo es obligatorio." };

  const record = {
    id: `demo-${Date.now()}-${crypto.randomBytes(2).toString("hex")}`,
    userId: user.id,
    title,
    author: user.name,
    province: user.province,
    stack,
    mode,
    boosts: 1,
    boostedBy: [user.id],
    notes: notes || "Demo publicado en TicoDev CR."
  };

  if (mode === "code") {
    const code = String(payload.code || "").trim();
    if (!code) return { error: "Escribe o carga código para tu demo en vivo." };
    record.code = code;
  } else if (mode === "link") {
    const liveUrl = String(payload.liveUrl || "").trim();
    if (!liveUrl) return { error: "Ingresa la URL del demo en vivo." };
    record.liveUrl = liveUrl;
  } else {
    if (payload.fileHtml) {
      record.fileHtml = String(payload.fileHtml);
    } else if (payload.fileUrl) {
      record.fileMime = String(payload.fileMime || "");
      record.fileUrl = String(payload.fileUrl);
    } else {
      return { error: "Adjunta un archivo de demo válido (video, imagen o HTML)." };
    }
  }

  return { record };
}

const server = http.createServer((req, res) => {
  const urlPath = (req.url || "/").split("?")[0];

  if (urlPath.startsWith("/api/")) {
    handleApi(req, res, urlPath);
    return;
  }

  const relPath = urlPath === "/" ? "index.html" : urlPath.replace(/^\/+/, "");
  if (relPath === "db.json" || relPath === "server.js") {
    res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Acceso denegado");
    return;
  }

  const fullPath = path.resolve(ROOT, relPath);
  if (!fullPath.startsWith(ROOT)) {
    res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Acceso denegado");
    return;
  }

  fs.readFile(fullPath, (err, content) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("No encontrado");
      return;
    }
    const ext = path.extname(fullPath).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
    res.end(content);
  });
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`TicoDev CR corriendo en http://127.0.0.1:${PORT}`);
});

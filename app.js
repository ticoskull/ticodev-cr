(() => {
  const SEED = window.TICODEV_SEED;

  const state = {
    user: null,
    jobs: [],
    demos: [],
    applications: []
  };

  let activeTab = "vacantes";
  let selectedStack = "all";
  let activeDemoMode = "file";
  let stagedFileDemo = null;
  let pendingAction = null; // Ej: () => openApplyModal(jobId, mode)

  // ---------- Cliente API ----------
  async function api(path, options = {}) {
    const res = await fetch(path, {
      credentials: "same-origin",
      headers: { "Content-Type": "application/json", ...(options.headers || {}) },
      ...options
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || "Error en la solicitud");
      err.status = res.status;
      throw err;
    }
    return data;
  }

  async function refreshData() {
    const data = await api("/api/data");
    state.user = data.user;
    state.jobs = data.jobs || [];
    state.demos = data.demos || [];
    state.applications = data.applications || [];
    renderAll();
  }

  // ---------- Utilidades ----------
  function escapeHtml(str) {
    return String(str ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }

  function showToast(message) {
    const container = document.getElementById("toast-container");
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transform = "translateX(20px)";
      el.style.transition = "all 0.28s ease";
      setTimeout(() => el.remove(), 300);
    }, 3400);
  }

  function animateCounter(el, target) {
    const start = Number(el.textContent) || 0;
    if (start === target) {
      el.textContent = String(target);
      return;
    }
    const duration = 420;
    const t0 = performance.now();
    function step(now) {
      const p = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(start + (target - start) * eased));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function updateCounters() {
    animateCounter(document.getElementById("stat-jobs"), state.jobs.length);
    animateCounter(document.getElementById("stat-demos"), state.demos.length);
    animateCounter(document.getElementById("stat-apps"), state.applications.length);
    document.getElementById("nav-apps-count").textContent = String(state.applications.length);
  }

  function renderAuthHeader() {
    const guestBox = document.getElementById("auth-guest-controls");
    const userBox = document.getElementById("auth-user-controls");
    const roleEl = document.getElementById("nav-user-role");
    const nameEl = document.getElementById("nav-user-name");

    if (!state.user) {
      guestBox.hidden = false;
      userBox.hidden = true;
    } else {
      guestBox.hidden = true;
      userBox.hidden = false;
      const isCompany = state.user.role === "company";
      roleEl.textContent = isCompany ? "EMPRESA CR" : "DEV CR";
      roleEl.classList.toggle("company", isCompany);
      nameEl.textContent = isCompany && state.user.companyName ? state.user.companyName : state.user.name;
    }
  }

  function renderAll() {
    renderAuthHeader();
    updateCounters();
    renderJobs();
    renderApplications();
    renderDemos();
    renderCompanySection();
    requestAnimationFrame(positionNavIndicator);
  }

  // ---------- Fondo Canvas Neón + Cursor Glow ----------
  function initNeonCanvas() {
    const canvas = document.getElementById("neon-canvas");
    const ctx = canvas.getContext("2d");
    const glow = document.getElementById("cursor-glow");
    let w = (canvas.width = window.innerWidth);
    let h = (canvas.height = window.innerHeight);

    const colors = ["#00f5d4", "#8b5cf6", "#ff2a85", "#38bdf8"];
    const nodes = Array.from({ length: Math.min(48, Math.floor(w / 28)) }, (_, i) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.45,
      vy: (Math.random() - 0.5) * 0.45,
      r: 1.5 + Math.random() * 1.8,
      color: colors[i % colors.length]
    }));

    window.addEventListener("mousemove", (e) => {
      glow.style.left = `${e.clientX}px`;
      glow.style.top = `${e.clientY}px`;
    });

    window.addEventListener("resize", () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    });

    function frame() {
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        a.x += a.vx;
        a.y += a.vy;
        if (a.x < 0 || a.x > w) a.vx *= -1;
        if (a.y < 0 || a.y > h) a.vy *= -1;

        ctx.beginPath();
        ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
        ctx.fillStyle = a.color;
        ctx.fill();

        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dist = Math.hypot(a.x - b.x, a.y - b.y);
          if (dist < 145) {
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = `rgba(0, 245, 212, ${(1 - dist / 145) * 0.14})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  // ---------- Navegación ----------
  function positionNavIndicator() {
    const activeBtn = document.querySelector(".nav-tab.active");
    const indicator = document.querySelector(".nav-indicator");
    if (!activeBtn || !indicator) return;
    indicator.style.width = `${activeBtn.offsetWidth}px`;
    indicator.style.transform = `translateX(${activeBtn.offsetLeft - 4}px)`;
  }

  function switchTab(tabName, scrollToViews = false) {
    activeTab = tabName;
    document.querySelectorAll(".nav-tab").forEach((btn) => {
      const isMatch = btn.dataset.tab === tabName;
      btn.classList.toggle("active", isMatch);
      btn.setAttribute("aria-selected", String(isMatch));
    });

    document.querySelectorAll(".view-panel").forEach((panel) => {
      const isMatch = panel.id === `view-${tabName}`;
      if (isMatch) {
        panel.hidden = false;
        panel.style.animation = "none";
        void panel.offsetWidth;
        panel.style.animation = "";
      } else {
        panel.hidden = true;
      }
    });

    positionNavIndicator();

    if (scrollToViews) {
      document.querySelector(".views-wrapper").scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  // ---------- Render: Vacantes CR ----------
  function getFilteredJobs() {
    const q = document.getElementById("search-jobs").value.trim().toLowerCase();
    const prov = document.getElementById("filter-province").value;
    const mod = document.getElementById("filter-modality").value;
    const lvl = document.getElementById("filter-level").value;

    return state.jobs.filter((job) => {
      if (prov !== "all" && job.province !== prov) return false;
      if (mod !== "all" && job.modality !== mod) return false;
      if (lvl !== "all" && job.level !== lvl) return false;
      if (selectedStack !== "all" && !job.stack.some((s) => s.toLowerCase() === selectedStack.toLowerCase())) {
        return false;
      }
      if (q) {
        const hay = `${job.title} ${job.company} ${job.province} ${job.stack.join(" ")} ${job.desc}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderJobs() {
    const grid = document.getElementById("jobs-grid");
    const summary = document.getElementById("filter-summary");
    const filtered = getFilteredJobs();

    summary.textContent = `Mostrando ${filtered.length} de ${state.jobs.length} vacantes en CR`;

    if (filtered.length === 0) {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <strong>No encontramos vacantes con esos filtros.</strong>
          <p>Prueba quitando algún filtro o publica una nueva vacante en el Portal Empresas.</p>
        </div>`;
      return;
    }

    grid.innerHTML = filtered
      .map((job, idx) => {
        const initials = escapeHtml(job.company.slice(0, 2).toUpperCase());
        const applied = state.applications.some((a) => a.jobId === job.id);
        return `
          <article class="job-card" style="animation-delay: ${Math.min(idx * 55, 320)}ms">
            <div>
              <div class="job-top">
                <div class="company-badge">
                  <span class="company-avatar">${initials}</span>
                  <div>
                    <div>${escapeHtml(job.company)}</div>
                    <small style="color:var(--text-muted);">${escapeHtml(job.locationDetail || job.province)}</small>
                  </div>
                </div>
                <span class="tag-pill ${job.modality === "Remoto CR" ? "cyan" : "purple"}">${escapeHtml(job.modality)}</span>
              </div>

              <h3 class="job-title">${escapeHtml(job.title)}</h3>
              <div class="job-meta-row">
                <span>📍 ${escapeHtml(job.province)}, CR</span>
                <span>⚡ Nivel ${escapeHtml(job.level)}</span>
              </div>
              <p class="job-desc">${escapeHtml(job.desc)}</p>
              <div class="job-demo-hint">
                <strong>Demo sugerido:</strong> ${escapeHtml(job.demoPrompt)}
              </div>
              <div class="tech-tags">
                ${job.stack.map((t) => `<span class="tech-tag">${escapeHtml(t)}</span>`).join("")}
              </div>
            </div>

            <div class="job-footer">
              <span class="job-salary">${escapeHtml(job.salary)}</span>
              <button class="btn ${applied ? "btn-neon-outline" : "btn-neon-primary"} btn-sm" data-apply-job="${escapeHtml(job.id)}">
                ${applied ? "Aplicar de nuevo" : "Aplicar + Subir Demo"}
              </button>
            </div>
          </article>
        `;
      })
      .join("");

    grid.querySelectorAll(".job-card").forEach((card) => {
      card.addEventListener("mousemove", (e) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${e.clientX - rect.left}px`);
        card.style.setProperty("--my", `${e.clientY - rect.top}px`);
      });
    });
  }

  // ---------- Render: Mi Proceso (Protegido) ----------
  function renderApplications() {
    const list = document.getElementById("applications-list");

    if (!state.user) {
      list.innerHTML = `
        <div class="auth-gate-card">
          <span class="tag-pill cyan">PRIVACIDAD PROTEGIDA</span>
          <h3>Inicia sesión para ver tu proceso en tiempo real</h3>
          <p>Tus postulaciones, demos privados y comentarios técnicos están protegidos con usuario y contraseña.</p>
          <button class="btn btn-neon-primary" data-open-auth="login">Iniciar Sesión o Crear Cuenta</button>
        </div>`;
      return;
    }

    if (state.user.role !== "dev") {
      list.innerHTML = `
        <div class="auth-gate-card">
          <span class="tag-pill pink">CUENTA DE EMPRESA</span>
          <h3>Estás conectado como Empresa Tech CR</h3>
          <p>Para gestionar candidatos y avanzar etapas, usa la pestaña <strong>Portal Empresas</strong>. Si quieres aplicar como programador, inicia sesión con una cuenta Dev.</p>
          <button class="btn btn-neon-outline" data-jump-tab="empresas">Ir a Portal Empresas</button>
        </div>`;
      return;
    }

    if (state.applications.length === 0) {
      list.innerHTML = `
        <div class="empty-state">
          <strong>Todavía no tienes postulaciones activas.</strong>
          <p>Explora las vacantes de Costa Rica, sube un demo de tu trabajo y sigue tu avance aquí.</p>
        </div>`;
      return;
    }

    list.innerHTML = state.applications
      .map((app) => {
        const pct = Math.round((app.stage / SEED.stages.length) * 100);
        const stepsHtml = SEED.stages
          .map((st) => {
            const cls = st.id < app.stage ? "done" : st.id === app.stage ? "current" : "";
            const statusText = st.id < app.stage ? "✓ Completada" : st.id === app.stage ? "● En curso" : "Pendiente";
            return `
              <div class="pipeline-step ${cls}">
                <span class="step-badge">${st.code} · ${statusText}</span>
                <strong>${escapeHtml(st.title)}</strong>
                <small>${escapeHtml(st.desc)}</small>
              </div>`;
          })
          .join("");

        return `
          <article class="app-card">
            <div class="app-card-head">
              <div>
                <h3>${escapeHtml(app.jobTitle)}</h3>
                <div class="app-submeta">
                  ${escapeHtml(app.company)} · 📍 ${escapeHtml(app.province)} · Candidato: <strong>${escapeHtml(app.devName)}</strong> (${escapeHtml(app.devProvince)}) · ${escapeHtml(app.updatedAt)}
                </div>
              </div>
              <span class="tag-pill ${app.stage === 4 ? "green" : "cyan"}">
                Etapa 0${app.stage} / 04 (${pct}%)
              </span>
            </div>

            <div class="progress-bar-outer">
              <div class="progress-bar-fill" style="width: ${pct}%"></div>
            </div>

            <div class="pipeline-track">${stepsHtml}</div>

            <div class="app-card-footer">
              <div class="feedback-note">
                <strong>Estado actual:</strong> ${escapeHtml(app.feedback)}
              </div>
              <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
                ${
                  app.demoId
                    ? `<button class="btn btn-neon-outline btn-sm" data-view-demo="${escapeHtml(app.demoId)}">Ver Demo Enviado (${escapeHtml(app.demoTitle)})</button>`
                    : ""
                }
              </div>
            </div>
          </article>`;
      })
      .join("");
  }

  // ---------- Render: Showcase de Demos CR ----------
  function renderDemoThumbnail(demo) {
    if (demo.mode === "code" && demo.code) {
      return `<iframe sandbox="allow-scripts" title="Miniatura ${escapeHtml(demo.title)}" srcdoc="${escapeHtml(demo.code)}"></iframe>`;
    }
    if (demo.mode === "file" && demo.fileHtml) {
      return `<iframe sandbox="allow-scripts" title="Miniatura ${escapeHtml(demo.title)}" srcdoc="${escapeHtml(demo.fileHtml)}"></iframe>`;
    }
    if (demo.mode === "file" && demo.fileUrl) {
      if (demo.fileMime && demo.fileMime.startsWith("video/")) {
        return `<video src="${escapeHtml(demo.fileUrl)}" muted loop playsinline autoplay></video>`;
      }
      if (demo.fileMime && demo.fileMime.startsWith("image/")) {
        return `<img src="${escapeHtml(demo.fileUrl)}" alt="${escapeHtml(demo.title)}" />`;
      }
    }
    return `
      <div style="padding:1.2rem;text-align:center;">
        <div style="font-family:'JetBrains Mono',monospace;color:var(--neon-cyan);font-size:0.86rem;">⚡ DEMO EN VIVO</div>
        <div style="font-size:0.78rem;color:var(--text-muted);margin-top:0.4rem;word-break:break-all;">${escapeHtml(demo.liveUrl || "Listo para probar")}</div>
      </div>`;
  }

  function renderDemos() {
    const grid = document.getElementById("demos-grid");

    grid.innerHTML = state.demos
      .map((demo, idx) => {
        const modeLabel = demo.mode === "code" ? "CÓDIGO EN VIVO" : demo.mode === "file" ? "ARCHIVO / MEDIA" : "ENLACE LIVE";
        const isBoosted = Boolean(demo.boostedByMe);
        return `
          <article class="demo-card" style="animation-delay: ${Math.min(idx * 55, 300)}ms">
            <div class="demo-thumb">
              <span class="demo-type-badge">${modeLabel}</span>
              ${renderDemoThumbnail(demo)}
            </div>
            <div class="demo-body">
              <h3>${escapeHtml(demo.title)}</h3>
              <div class="demo-author">Por <strong>${escapeHtml(demo.author)}</strong> · 📍 ${escapeHtml(demo.province)}, CR</div>
              <p class="job-desc" style="margin:0;">${escapeHtml(demo.notes || "Prototipo interactivo publicado en TicoDev CR.")}</p>
              <div class="tech-tags" style="margin-bottom:0.2rem;">
                ${(demo.stack || []).map((t) => `<span class="tech-tag">${escapeHtml(t)}</span>`).join("")}
              </div>
              <div class="demo-actions">
                <button class="btn-boost ${isBoosted ? "boosted" : ""}" data-boost-demo="${escapeHtml(demo.id)}">
                  ⚡ ${demo.boosts || 0} Boosts
                </button>
                <button class="btn btn-neon-outline btn-sm" data-view-demo="${escapeHtml(demo.id)}">
                  Probar Demo
                </button>
              </div>
            </div>
          </article>`;
      })
      .join("");
  }

  // ---------- Render: Portal de Empresas (Protegido por Rol) ----------
  function renderCompanySection() {
    const view = document.getElementById("view-empresas");
    const layout = view.querySelector(".company-layout");
    let gate = document.getElementById("company-auth-gate");

    if (!state.user || state.user.role !== "company") {
      layout.hidden = true;
      if (!gate) {
        gate = document.createElement("div");
        gate.id = "company-auth-gate";
        view.appendChild(gate);
      }
      gate.hidden = false;
      gate.innerHTML = `
        <div class="auth-gate-card">
          <span class="tag-pill pink">PORTAL EMPRESARIAL PROTEGIDO</span>
          <h3>${!state.user ? "Inicia sesión como Empresa Tech CR" : "Acceso exclusivo para cuentas de Empresa"}</h3>
          <p>${
            !state.user
              ? "Para publicar vacantes y revisar demos privados de candidatos en Costa Rica necesitas autenticarte con una cuenta de empresa."
              : "Tu sesión actual es de Programador CR. Cierra sesión o entra con una cuenta de empresa (puedes probar con Demo Empresa)."
          }</p>
          <button class="btn btn-neon-primary" data-open-auth="login">
            ${!state.user ? "Iniciar Sesión / Registrar Empresa" : "Cambiar a Cuenta de Empresa"}
          </button>
        </div>`;
      return;
    }

    if (gate) gate.hidden = true;
    layout.hidden = false;

    const compInput = document.getElementById("comp-name");
    if (state.user.companyName && !compInput.value) {
      compInput.value = state.user.companyName;
    }

    const container = document.getElementById("company-applicants-list");
    if (state.applications.length === 0) {
      container.innerHTML = `<div class="empty-state">Aún no hay postulaciones para las vacantes de tu empresa.</div>`;
      return;
    }

    container.innerHTML = state.applications
      .map((app) => {
        const currentStage = SEED.stages.find((s) => s.id === app.stage) || SEED.stages[0];
        const canAdvance = app.stage < 4;
        return `
          <div class="applicant-item">
            <div class="applicant-top">
              <div>
                <strong>${escapeHtml(app.devName)}</strong>
                <span style="color:var(--text-muted);font-size:0.82rem;"> · 📍 ${escapeHtml(app.devProvince)}</span>
                <div style="font-size:0.83rem;color:var(--neon-cyan);margin-top:0.15rem;">
                  ${escapeHtml(app.jobTitle)} (${escapeHtml(app.company)})
                </div>
              </div>
              <span class="tag-pill ${app.stage === 4 ? "green" : "purple"}">
                ${escapeHtml(currentStage.code)} · ${escapeHtml(currentStage.title)}
              </span>
            </div>
            <div style="font-size:0.8rem;color:var(--text-soft);">
              Demo: <strong>${escapeHtml(app.demoTitle || "Sin demo")}</strong>
            </div>
            <div class="applicant-actions">
              ${
                app.demoId
                  ? `<button class="btn btn-glass btn-sm" data-view-demo="${escapeHtml(app.demoId)}">Inspeccionar Demo</button>`
                  : ""
              }
              <button class="btn ${canAdvance ? "btn-neon-primary" : "btn-neon-outline"} btn-sm" data-advance-app="${escapeHtml(app.id)}" ${canAdvance ? "" : "disabled"}>
                ${canAdvance ? `Avanzar a Etapa 0${app.stage + 1} →` : "✓ Oferta Enviada"}
              </button>
            </div>
          </div>`;
      })
      .join("");
  }

  // ---------- Modales: Auth ----------
  function switchAuthTab(tab) {
    document.querySelectorAll(".auth-tab").forEach((b) => {
      b.classList.toggle("active", b.dataset.authTab === tab);
    });
    document.getElementById("login-form").hidden = tab !== "login";
    document.getElementById("register-form").hidden = tab !== "register";
    const err = document.getElementById("auth-error-banner");
    err.hidden = true;
    err.textContent = "";
  }

  function openAuthModal(tab = "login", notice = "") {
    switchAuthTab(tab);
    if (notice) showToast(notice);
    document.getElementById("auth-modal").hidden = false;
    document.body.style.overflow = "hidden";
  }

  function showAuthError(msg) {
    const err = document.getElementById("auth-error-banner");
    err.textContent = msg;
    err.hidden = false;
  }

  function updatePasswordStrength(pw) {
    const bar = document.getElementById("reg-strength-bar");
    const label = document.getElementById("reg-strength-label");
    let score = 0;
    if (pw.length >= 8) score++;
    if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
    if (/\d/.test(pw)) score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;

    const widths = ["0%", "28%", "55%", "80%", "100%"];
    const colors = ["transparent", "#ff2a85", "#ffb703", "#38bdf8", "#39ff14"];
    const labels = ["—", "Débil", "Media", "Buena", "Fuerte ⚡"];
    bar.style.width = widths[score];
    bar.style.background = colors[score];
    label.textContent = `Seguridad de contraseña: ${labels[score]}`;
  }

  // ---------- Modales: Aplicar & Subir Demo ----------
  function setDemoMode(mode) {
    activeDemoMode = mode;
    document.querySelectorAll(".demo-mode-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.demoMode === mode);
    });
    document.getElementById("demo-panel-file").hidden = mode !== "file";
    document.getElementById("demo-panel-code").hidden = mode !== "code";
    document.getElementById("demo-panel-link").hidden = mode !== "link";

    if (mode === "code") {
      const codeInput = document.getElementById("demo-code-input");
      if (!codeInput.value.trim()) {
        codeInput.value = SEED.sampleCodeDemo;
      }
      runCodePreview();
    }
  }

  function runCodePreview() {
    const code = document.getElementById("demo-code-input").value;
    document.getElementById("demo-code-iframe").srcdoc = code;
  }

  function openApplyModal(jobId = null, defaultDemoMode = "file") {
    if (!state.user) {
      pendingAction = () => openApplyModal(jobId, defaultDemoMode);
      openAuthModal("login", "🔒 Inicia sesión para proteger tu cuenta y subir tu demo.");
      return;
    }

    if (jobId && state.user.role !== "dev") {
      showToast("⚠️ Estás en una cuenta de Empresa. Para aplicar a vacantes usa una cuenta de Programador CR.");
      return;
    }

    const modal = document.getElementById("apply-modal");
    const job = jobId ? state.jobs.find((j) => j.id === jobId) : null;

    document.getElementById("apply-form").reset();
    document.getElementById("dev-cr-confirm").checked = true;
    stagedFileDemo = null;
    document.getElementById("demo-file-preview").hidden = true;
    document.getElementById("demo-file-preview").innerHTML = "";

    // Pre-cargar datos autenticados del usuario para evitar suplantación
    const nameInput = document.getElementById("dev-name");
    const emailInput = document.getElementById("dev-email");
    const provInput = document.getElementById("dev-province");
    nameInput.value = state.user.name;
    emailInput.value = state.user.email;
    provInput.value = state.user.province || "San José";
    nameInput.readOnly = true;
    emailInput.readOnly = true;

    if (job) {
      document.getElementById("apply-job-id").value = job.id;
      document.getElementById("apply-job-company").textContent = job.company.toUpperCase();
      document.getElementById("apply-modal-title").textContent = `Aplicar: ${job.title}`;
      document.getElementById("apply-job-meta").textContent = `📍 ${job.province}, CR · ${job.modality} · ${job.salary}`;
      document.getElementById("apply-job-brief").innerHTML = `<strong>Demo sugerido por la empresa:</strong> ${escapeHtml(job.demoPrompt)}`;
      document.getElementById("apply-job-brief").hidden = false;
    } else {
      document.getElementById("apply-job-id").value = "";
      document.getElementById("apply-job-company").textContent = "SHOWCASE COSTA RICA";
      document.getElementById("apply-modal-title").textContent = "Publicar Demo en TicoDev CR";
      document.getElementById("apply-job-meta").textContent = "Comparte tu código, video o prototipo con empresas y devs de todo el país";
      document.getElementById("apply-job-brief").hidden = true;
    }

    setDemoMode(defaultDemoMode);
    modal.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeModal(id) {
    document.getElementById(id).hidden = true;
    document.body.style.overflow = "";
  }

  function handleSelectedFile(file) {
    if (!file) return;
    const preview = document.getElementById("demo-file-preview");
    const mime = file.type || "";

    if (file.size > 4_200_000) {
      showToast("⚠️ El archivo supera 4.2 MB. Usa un video más corto o pega un enlace/código en vivo.");
      return;
    }

    if (mime === "text/html" || file.name.endsWith(".html") || file.name.endsWith(".htm")) {
      const reader = new FileReader();
      reader.onload = () => {
        stagedFileDemo = { name: file.name, mime: "text/html", html: String(reader.result || "") };
        preview.hidden = false;
        preview.innerHTML = `
          <div style="font-size:0.8rem;color:var(--neon-cyan);margin-bottom:0.4rem;">✓ Prototipo HTML cargado: ${escapeHtml(file.name)}</div>
          <iframe sandbox="allow-scripts" style="width:100%;height:190px;border:none;border-radius:8px;" srcdoc="${escapeHtml(stagedFileDemo.html)}"></iframe>`;
      };
      reader.readAsText(file);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      stagedFileDemo = { name: file.name, mime, dataUrl: String(reader.result || "") };
      preview.hidden = false;
      if (mime.startsWith("video/")) {
        preview.innerHTML = `
          <div style="font-size:0.8rem;color:var(--neon-cyan);margin-bottom:0.4rem;">✓ Video listo: ${escapeHtml(file.name)}</div>
          <video src="${escapeHtml(stagedFileDemo.dataUrl)}" controls playsinline></video>`;
      } else if (mime.startsWith("image/")) {
        preview.innerHTML = `
          <div style="font-size:0.8rem;color:var(--neon-cyan);margin-bottom:0.4rem;">✓ Imagen lista: ${escapeHtml(file.name)}</div>
          <img src="${escapeHtml(stagedFileDemo.dataUrl)}" alt="Vista previa del demo" />`;
      } else {
        preview.innerHTML = `<div style="font-size:0.85rem;color:var(--neon-cyan);">✓ Archivo cargado: ${escapeHtml(file.name)}</div>`;
      }
    };
    reader.readAsDataURL(file);
  }

  function openDemoViewer(demoId) {
    const demo = state.demos.find((d) => d.id === demoId);
    if (!demo) return;

    const modal = document.getElementById("demo-viewer-modal");
    document.getElementById("viewer-author").textContent = `${demo.author.toUpperCase()} · ${demo.province.toUpperCase()}, CR`;
    document.getElementById("viewer-title").textContent = demo.title;
    document.getElementById("viewer-subtitle").textContent = demo.notes || "Demo interactivo subido en TicoDev CR";

    const stage = document.getElementById("viewer-stage");
    if (demo.mode === "code" && demo.code) {
      stage.innerHTML = `<iframe sandbox="allow-scripts" title="Demo interactivo" srcdoc="${escapeHtml(demo.code)}"></iframe>`;
    } else if (demo.mode === "file" && demo.fileHtml) {
      stage.innerHTML = `<iframe sandbox="allow-scripts" title="Demo HTML" srcdoc="${escapeHtml(demo.fileHtml)}"></iframe>`;
    } else if (demo.mode === "file" && demo.fileUrl) {
      if (demo.fileMime && demo.fileMime.startsWith("video/")) {
        stage.innerHTML = `<video src="${escapeHtml(demo.fileUrl)}" controls autoplay playsinline></video>`;
      } else {
        stage.innerHTML = `<img src="${escapeHtml(demo.fileUrl)}" alt="${escapeHtml(demo.title)}" />`;
      }
    } else if (demo.mode === "link" && demo.liveUrl) {
      stage.innerHTML = `
        <div style="padding:2rem;text-align:center;">
          <p style="color:var(--text-soft);margin-bottom:1rem;">Este demo está desplegado externamente:</p>
          <a href="${escapeHtml(demo.liveUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-neon-primary">
            Abrir Demo en Nueva Pestaña ↗
          </a>
        </div>`;
    } else {
      stage.innerHTML = `<div style="padding:2rem;color:var(--text-muted);">Vista previa no disponible.</div>`;
    }

    document.getElementById("viewer-footer").innerHTML = `
      <div class="tech-tags" style="margin:0;">
        ${(demo.stack || []).map((t) => `<span class="tech-tag">${escapeHtml(t)}</span>`).join("")}
      </div>
      <button class="btn-boost ${demo.boostedByMe ? "boosted" : ""}" data-boost-demo="${escapeHtml(demo.id)}">⚡ ${demo.boosts || 0} Boosts</button>`;

    modal.hidden = false;
    document.body.style.overflow = "hidden";
  }

  // ---------- Eventos ----------
  function bindEvents() {
    document.querySelectorAll(".nav-tab").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab, true));
    });

    document.querySelectorAll("[data-jump]").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.jump, true));
    });

    document.querySelector(".brand").addEventListener("click", (e) => {
      e.preventDefault();
      switchTab("vacantes", false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    document.getElementById("btn-open-login").addEventListener("click", () => openAuthModal("login"));
    document.getElementById("btn-logout").addEventListener("click", async () => {
      await api("/api/auth/logout", { method: "POST" });
      pendingAction = null;
      await refreshData();
      showToast("🔒 Sesión cerrada de forma segura.");
    });

    document.querySelectorAll(".auth-tab").forEach((btn) => {
      btn.addEventListener("click", () => switchAuthTab(btn.dataset.authTab));
    });

    document.getElementById("reg-role").addEventListener("change", (e) => {
      const isCompany = e.target.value === "company";
      document.getElementById("reg-company-wrap").hidden = !isCompany;
      document.getElementById("reg-company-name").required = isCompany;
    });

    document.getElementById("reg-password").addEventListener("input", (e) => {
      updatePasswordStrength(e.target.value);
    });

    document.querySelectorAll(".toggle-pass-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const input = document.getElementById(btn.dataset.togglePass);
        input.type = input.type === "password" ? "text" : "password";
      });
    });

    document.getElementById("btn-fill-dev").addEventListener("click", () => {
      document.getElementById("login-email").value = "camila@ticodev.cr";
      document.getElementById("login-password").value = "PuraVida2026!";
    });

    document.getElementById("btn-fill-company").addEventListener("click", () => {
      document.getElementById("login-email").value = "talento@arenalcloud.cr";
      document.getElementById("login-password").value = "ArenalCR2026!";
    });

    document.getElementById("login-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await api("/api/auth/login", {
          method: "POST",
          body: JSON.stringify({
            email: document.getElementById("login-email").value.trim(),
            password: document.getElementById("login-password").value
          })
        });
        closeModal("auth-modal");
        await refreshData();
        showToast(`⚡ ¡Bienvenido/a, ${state.user.name}!`);
        if (pendingAction) {
          const fn = pendingAction;
          pendingAction = null;
          fn();
        }
      } catch (err) {
        showAuthError(err.message);
      }
    });

    document.getElementById("register-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await api("/api/auth/register", {
          method: "POST",
          body: JSON.stringify({
            role: document.getElementById("reg-role").value,
            province: document.getElementById("reg-province").value,
            name: document.getElementById("reg-name").value.trim(),
            companyName: document.getElementById("reg-company-name").value.trim(),
            email: document.getElementById("reg-email").value.trim(),
            password: document.getElementById("reg-password").value
          })
        });
        closeModal("auth-modal");
        await refreshData();
        showToast(`🚀 Cuenta protegida creada para ${state.user.name}.`);
        if (pendingAction) {
          const fn = pendingAction;
          pendingAction = null;
          fn();
        }
      } catch (err) {
        showAuthError(err.message);
      }
    });

    document.getElementById("btn-quick-demo").addEventListener("click", () => openApplyModal(null, "file"));
    document.getElementById("btn-open-standalone-demo").addEventListener("click", () => openApplyModal(null, "file"));
    document.getElementById("btn-hero-playground").addEventListener("click", () => openApplyModal(null, "code"));
    document.getElementById("btn-go-apply-from-process").addEventListener("click", () => switchTab("vacantes", true));

    // Filtros de vacantes
    ["search-jobs", "filter-province", "filter-modality", "filter-level"].forEach((id) => {
      document.getElementById(id).addEventListener("input", renderJobs);
      document.getElementById(id).addEventListener("change", renderJobs);
    });

    document.getElementById("stack-chips").addEventListener("click", (e) => {
      const chip = e.target.closest(".chip");
      if (!chip) return;
      selectedStack = chip.dataset.stack;
      document.querySelectorAll("#stack-chips .chip").forEach((c) => c.classList.toggle("active", c === chip));
      renderJobs();
    });

    // Delegación global
    document.body.addEventListener("click", async (e) => {
      const openAuthBtn = e.target.closest("[data-open-auth]");
      if (openAuthBtn) {
        openAuthModal(openAuthBtn.dataset.openAuth);
        return;
      }

      const jumpTabBtn = e.target.closest("[data-jump-tab]");
      if (jumpTabBtn) {
        switchTab(jumpTabBtn.dataset.jumpTab, true);
        return;
      }

      const applyBtn = e.target.closest("[data-apply-job]");
      if (applyBtn) {
        openApplyModal(applyBtn.dataset.applyJob, "file");
        return;
      }

      const viewDemoBtn = e.target.closest("[data-view-demo]");
      if (viewDemoBtn) {
        openDemoViewer(viewDemoBtn.dataset.viewDemo);
        return;
      }

      const boostBtn = e.target.closest("[data-boost-demo]");
      if (boostBtn) {
        const id = boostBtn.dataset.boostDemo;
        if (!state.user) {
          openAuthModal("login", "🔒 Inicia sesión para dar Boosts a los demos.");
          return;
        }
        try {
          const { demo } = await api(`/api/demos/${encodeURIComponent(id)}/boost`, { method: "POST" });
          const idx = state.demos.findIndex((d) => d.id === id);
          if (idx >= 0) state.demos[idx] = demo;
          renderDemos();
          if (!document.getElementById("demo-viewer-modal").hidden) openDemoViewer(id);
          if (demo.boostedByMe) showToast(`⚡ ¡Le diste un Boost Neón a "${demo.title}"!`);
        } catch (err) {
          showToast(`⚠️ ${err.message}`);
        }
        return;
      }

      const advBtn = e.target.closest("[data-advance-app]");
      if (advBtn) {
        const id = advBtn.dataset.advanceApp;
        try {
          const { application } = await api(`/api/applications/${encodeURIComponent(id)}/stage`, { method: "PATCH" });
          await refreshData();
          showToast(`🚀 ${application.devName} avanzó a Etapa 0${application.stage}`);
        } catch (err) {
          showToast(`⚠️ ${err.message}`);
        }
        return;
      }

      const closeBtn = e.target.closest("[data-close-modal]");
      if (closeBtn) {
        closeModal(closeBtn.dataset.closeModal);
      }
    });

    document.querySelectorAll(".modal-backdrop").forEach((backdrop) => {
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) closeModal(backdrop.id);
      });
    });

    document.querySelectorAll(".demo-mode-btn").forEach((btn) => {
      btn.addEventListener("click", () => setDemoMode(btn.dataset.demoMode));
    });

    const dropzone = document.getElementById("demo-dropzone");
    const fileInput = document.getElementById("demo-file-input");
    dropzone.addEventListener("click", () => fileInput.click());
    dropzone.addEventListener("dragover", (e) => {
      e.preventDefault();
      dropzone.classList.add("dragover");
    });
    dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dragover"));
    dropzone.addEventListener("drop", (e) => {
      e.preventDefault();
      dropzone.classList.remove("dragover");
      if (e.dataTransfer.files[0]) handleSelectedFile(e.dataTransfer.files[0]);
    });
    fileInput.addEventListener("change", (e) => {
      if (e.target.files[0]) handleSelectedFile(e.target.files[0]);
    });

    document.getElementById("btn-load-sample-code").addEventListener("click", () => {
      document.getElementById("demo-code-input").value = SEED.sampleCodeDemo;
      runCodePreview();
    });
    document.getElementById("btn-run-code").addEventListener("click", runCodePreview);

    document.getElementById("apply-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const jobId = document.getElementById("apply-job-id").value;
      const devProvince = document.getElementById("dev-province").value;
      const devGithub = document.getElementById("dev-github").value.trim();
      const devStack = document
        .getElementById("dev-stack")
        .value.split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const demoTitle = document.getElementById("demo-title").value.trim();
      const notes = document.getElementById("dev-notes").value.trim();

      const demoPayload = {
        title: demoTitle,
        mode: activeDemoMode,
        stack: devStack,
        notes: notes || "Demo enviado en TicoDev CR."
      };

      if (activeDemoMode === "file") {
        if (!stagedFileDemo) {
          showToast("⚠️ Selecciona un archivo (video, imagen o HTML) o cambia a Código en Vivo / Enlace.");
          return;
        }
        if (stagedFileDemo.html) {
          demoPayload.fileHtml = stagedFileDemo.html;
        } else {
          demoPayload.fileMime = stagedFileDemo.mime;
          demoPayload.fileUrl = stagedFileDemo.dataUrl;
        }
      } else if (activeDemoMode === "code") {
        const code = document.getElementById("demo-code-input").value.trim();
        if (!code) {
          showToast("⚠️ Escribe o carga un código para tu demo en vivo.");
          return;
        }
        demoPayload.code = code;
      } else if (activeDemoMode === "link") {
        const liveUrl = document.getElementById("demo-live-url").value.trim();
        if (!liveUrl) {
          showToast("⚠️ Ingresa la URL de tu demo desplegado.");
          return;
        }
        demoPayload.liveUrl = liveUrl;
      }

      try {
        if (jobId) {
          await api("/api/applications", {
            method: "POST",
            body: JSON.stringify({
              jobId,
              devProvince,
              devGithub,
              devStack,
              notes,
              demo: demoPayload
            })
          });
          await refreshData();
          closeModal("apply-modal");
          switchTab("proceso", true);
          showToast("⚡ ¡Postulación protegida y demo enviados!");
        } else {
          await api("/api/demos", {
            method: "POST",
            body: JSON.stringify(demoPayload)
          });
          await refreshData();
          closeModal("apply-modal");
          switchTab("demos", true);
          showToast("⚡ ¡Demo publicado en el Showcase de Costa Rica!");
        }
      } catch (err) {
        showToast(`⚠️ ${err.message}`);
      }
    });

    document.getElementById("company-job-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        const { job } = await api("/api/jobs", {
          method: "POST",
          body: JSON.stringify({
            company: document.getElementById("comp-name").value.trim(),
            province: document.getElementById("comp-province").value,
            title: document.getElementById("comp-title").value.trim(),
            level: document.getElementById("comp-level").value,
            modality: document.getElementById("comp-modality").value,
            salary: document.getElementById("comp-salary").value.trim(),
            stack: document
              .getElementById("comp-stack")
              .value.split(",")
              .map((s) => s.trim())
              .filter(Boolean),
            demoPrompt: document.getElementById("comp-demo-prompt").value.trim(),
            desc: document.getElementById("comp-desc").value.trim()
          })
        });
        await refreshData();
        e.target.reset();
        switchTab("vacantes", true);
        showToast(`🚀 Vacante "${job.title}" publicada en TicoDev CR.`);
      } catch (err) {
        showToast(`⚠️ ${err.message}`);
      }
    });

    window.addEventListener("resize", positionNavIndicator);
  }

  // ---------- Inicialización ----------
  initNeonCanvas();
  bindEvents();
  refreshData().catch((err) => showToast(`⚠️ Error conectando al servidor: ${err.message}`));
})();

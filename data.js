window.TICODEV_SEED = {
  stages: [
    {
      id: 1,
      code: "01",
      title: "Postulación & Demo",
      desc: "Perfil CR validado y demo adjunto."
    },
    {
      id: 2,
      code: "02",
      title: "Revisión Técnica",
      desc: "El equipo evalúa código y demo en vivo."
    },
    {
      id: 3,
      code: "03",
      title: "Entrevista / Live Coding",
      desc: "Sesión técnica con ingeniería en CR."
    },
    {
      id: 4,
      code: "04",
      title: "Oferta Pura Vida",
      desc: "Propuesta final y bienvenida al equipo."
    }
  ],

  sampleCodeDemo: `<!DOCTYPE html>
<html>
<head>
<style>
  body {
    margin: 0; height: 100vh; display: grid; place-items: center;
    background: #060914; font-family: system-ui, sans-serif; color: #f8fafc;
  }
  .card {
    padding: 20px 28px; border-radius: 16px; text-align: center;
    background: rgba(15, 23, 42, 0.85);
    border: 1px solid #00f5d4;
    box-shadow: 0 0 28px rgba(0, 245, 212, 0.35);
  }
  button {
    margin-top: 10px; padding: 8px 16px; border: none; border-radius: 10px;
    background: linear-gradient(135deg, #00f5d4, #ff2a85);
    color: #030712; font-weight: 700; cursor: pointer;
  }
</style>
</head>
<body>
  <div class="card">
    <h3 style="margin:0 0 6px;color:#00f5d4;">⚡ Demo Neón CR</h3>
    <p id="msg" style="margin:0;font-size:13px;color:#cbd5e1;">Clicks interactivos: 0</p>
    <button onclick="hit()">Probar Interacción</button>
  </div>
  <script>
    let count = 0;
    function hit() {
      count++;
      document.getElementById('msg').textContent = 'Clicks interactivos: ' + count + ' 🚀';
    }
  </script>
</body>
</html>`,

  jobs: [
    {
      id: "job-cr-1",
      company: "Arenal Cloud Labs",
      province: "Heredia",
      locationDetail: "Zona Franca América, Heredia",
      title: "Senior Frontend Engineer (React + TypeScript)",
      level: "Senior",
      modality: "Híbrido GAM",
      salary: "$4,500 - $5,800 / mes",
      stack: ["React", "TypeScript", "Next.js", "CSS"],
      demoPrompt: "Sube una micro-interfaz interactiva o video corto mostrando manejo de estado y animaciones.",
      desc: "Construye interfaces de telemetría en tiempo real para clientes fintech desde nuestro hub en Heredia."
    },
    {
      id: "job-cr-2",
      company: "Volcán AI Systems",
      province: "San José",
      locationDetail: "Escazú / Avenida Escazú",
      title: "Full-Stack Developer (Node.js + Python)",
      level: "Mid",
      modality: "Remoto CR",
      salary: "₡2,100,000 - ₡2,750,000 / mes",
      stack: ["Node.js", "Python", "TypeScript", "AWS"],
      demoPrompt: "Comparte un endpoint, script o demo interactivo que consuma datos y muestre resultados claros.",
      desc: "Desarrolla flujos de automatización e integraciones con modelos de lenguaje para startups latinoamericanas."
    },
    {
      id: "job-cr-3",
      company: "Pacífico Fintech CR",
      province: "Guanacaste",
      locationDetail: "Liberia / Remoto desde cualquier provincia",
      title: "Backend Engineer en Go & Microservicios",
      level: "Senior",
      modality: "Remoto CR",
      salary: "$4,800 - $6,200 / mes",
      stack: ["Go", "AWS", "PostgreSQL", "Docker"],
      demoPrompt: "Adjunta enlace a repositorio o video explicando arquitectura concurrente o API REST.",
      desc: "Diseña pasarelas de pago SINPE Móvil y procesamiento distribuido de alta disponibilidad."
    },
    {
      id: "job-cr-4",
      company: "Irazú Robotics",
      province: "Cartago",
      locationDetail: "Parque Tecnológico TEC, Cartago",
      title: "Software Engineer Junior (Python / Web)",
      level: "Junior",
      modality: "Presencial",
      salary: "₡1,150,000 - ₡1,450,000 / mes",
      stack: ["Python", "React", "TypeScript"],
      demoPrompt: "Sube un prototipo web o captura/video de un proyecto personal o universitario funcional.",
      desc: "Únete al equipo de visualización de sensores agrícolas inteligentes junto a egresados del TEC y UCR."
    },
    {
      id: "job-cr-5",
      company: "Tamarindo Mobile Studio",
      province: "Alajuela",
      locationDetail: "El Coyol, Alajuela",
      title: "Mobile Developer (Flutter / Dart)",
      level: "Mid",
      modality: "Remoto CR",
      salary: "$3,400 - $4,400 / mes",
      stack: ["Flutter", "Dart", "Firebase", "TypeScript"],
      demoPrompt: "Sube un video corto (.mp4/.webm) navegando tu app móvil o un prototipo web interactivo.",
      desc: "Crea experiencias móviles rápidas para turismo sostenible y reservas en todo Costa Rica."
    },
    {
      id: "job-cr-6",
      company: "Caribe Edge Security",
      province: "Limón",
      locationDetail: "Puerto Limón / Remoto CR",
      title: "Systems & Rust Developer",
      level: "Lead",
      modality: "Remoto CR",
      salary: "$5,600 - $7,000 / mes",
      stack: ["Rust", "Go", "AWS", "Linux"],
      demoPrompt: "Enlace a crate/repo o demo técnico mostrando optimización o seguridad.",
      desc: "Lidera herramientas CLI y motores de inspección de tráfico de baja latencia desde Costa Rica."
    }
  ],

  demos: [
    {
      id: "demo-seed-1",
      title: "Monitor de Latencia SINPE en Vivo",
      author: "Mateo Jiménez",
      province: "San José",
      stack: ["TypeScript", "Canvas", "SVG"],
      mode: "code",
      boosts: 24,
      code: `<!DOCTYPE html>
<html>
<head>
<style>
  body { margin:0; height:100vh; display:grid; place-items:center; background:#050814; color:#f8fafc; font-family:monospace; }
  .box { width:86%; padding:18px; border-radius:14px; border:1px solid #00f5d4; background:#0b1124; box-shadow:0 0 26px rgba(0,245,212,.28); }
  .bar-wrap { height:10px; background:#1e293b; border-radius:99px; overflow:hidden; margin:10px 0; }
  .bar { height:100%; width:64%; background:linear-gradient(90deg,#00f5d4,#ff2a85); transition:width .4s ease; }
  button { background:#00f5d4; color:#030712; border:none; padding:6px 12px; border-radius:8px; font-weight:700; cursor:pointer; }
</style>
</head>
<body>
  <div class="box">
    <div style="color:#00f5d4;font-weight:700;">SINPE-PULSE // SAN JOSÉ NODE</div>
    <div id="lat" style="margin-top:6px;font-size:13px;">Latencia actual: 18 ms</div>
    <div class="bar-wrap"><div class="bar" id="bar"></div></div>
    <button onclick="ping()">Simular Ping CR</button>
  </div>
  <script>
    function ping(){
      const ms = Math.floor(8 + Math.random()*38);
      document.getElementById('lat').textContent = 'Latencia actual: ' + ms + ' ms';
      document.getElementById('bar').style.width = Math.min(100, ms*2) + '%';
    }
  </script>
</body>
</html>`,
      notes: "Visualizador ligero sin dependencias para monitoreo de nodos financieros en el GAM."
    },
    {
      id: "demo-seed-2",
      title: "Calculadora Salarial Dev CR (CRC ↔ USD)",
      author: "Valeria Solís",
      province: "Heredia",
      stack: ["JavaScript", "CSS Neón"],
      mode: "code",
      boosts: 19,
      code: `<!DOCTYPE html>
<html>
<head>
<style>
  body { margin:0; height:100vh; display:grid; place-items:center; background:#070914; color:#f8fafc; font-family:system-ui; }
  .panel { width:84%; padding:18px; border-radius:16px; border:1px solid #ff2a85; background:#0e1326; box-shadow:0 0 24px rgba(255,42,133,.28); }
  input { width:100%; padding:8px; border-radius:8px; border:1px solid #475569; background:#05070e; color:#fff; margin:8px 0; box-sizing:border-box; }
  .res { color:#39ff14; font-weight:700; font-size:15px; }
</style>
</head>
<body>
  <div class="panel">
    <strong style="color:#ff7ab6;">Conversor Tech CR (₡515/$)</strong>
    <input type="number" id="usd" value="4000" oninput="calc()" />
    <div class="res" id="out">₡2,060,000 / mes</div>
  </div>
  <script>
    function calc(){
      const v = Number(document.getElementById('usd').value || 0);
      document.getElementById('out').textContent = '₡' + (v * 515).toLocaleString('en-US') + ' / mes';
    }
  </script>
</body>
</html>`,
      notes: "Prototipo interactivo para comparar ofertas salariales en colones y dólares en Costa Rica."
    }
  ],

  applications: [
    {
      id: "app-seed-1",
      jobId: "job-cr-1",
      jobTitle: "Senior Frontend Engineer (React + TypeScript)",
      company: "Arenal Cloud Labs",
      province: "Heredia",
      devName: "Camila Quesada",
      devProvince: "Cartago",
      devEmail: "camila@ticodev.cr",
      devGithub: "https://github.com/camila-cr",
      devStack: ["React", "TypeScript", "CSS"],
      stage: 2,
      demoId: "demo-seed-1",
      demoTitle: "Monitor de Latencia SINPE en Vivo",
      notes: "Implementé transiciones suaves con SVG y estado reactivo sin librerías externas.",
      feedback: "Equipo de Heredia: ¡Muy limpio el demo! Estamos revisando tu código para agendar Live Coding.",
      updatedAt: "Hoy · hace 2 horas"
    }
  ]
};

# TicoDev.cr ⚡

Plataforma web interactiva con estética neón diseñada exclusivamente para programadores y empresas tecnológicas en **Costa Rica**.

## Características principales

- **Vacantes en Costa Rica:** Filtrado por las 7 provincias, modalidad (`Remoto CR`, `Híbrido GAM`, `Presencial`), nivel y stack tecnológico.
- **Subida de Demos de Trabajo (3 modos):**
  - Archivo / Video (`.mp4`, `.webm`, imágenes o prototipos `.html`).
  - Editor de código en vivo (HTML/CSS/JS con vista previa en `iframe` aislado).
  - Enlace a demo desplegado o repositorio.
- **Seguimiento del Proceso (`Mi Proceso`):** Pipeline visual de 4 etapas en tiempo real (`01. Postulación & Demo`, `02. Revisión Técnica`, `03. Entrevista / Live Coding`, `04. Oferta Pura Vida`).
- **Portal de Empresas:** Publicación de nuevas vacantes en Costa Rica, revisión de demos y avance de etapa de candidatos.
- **Autenticación y Privacidad:** Registro e inicio de sesión con contraseñas protegidas mediante `crypto.scryptSync` + salt aleatorio y sesiones con cookies `HttpOnly`, separando permisos entre `Programador CR` y `Empresa Tech CR`.

## Cómo ejecutarlo localmente

Requiere **Node.js 18+** (no necesita instalar dependencias externas):

```bash
npm start
```

Luego abre en tu navegador:

```text
http://127.0.0.1:4173
```

> Nota: al iniciar por primera vez, `server.js` genera automáticamente el archivo local `db.json` (excluido en `.gitignore`).

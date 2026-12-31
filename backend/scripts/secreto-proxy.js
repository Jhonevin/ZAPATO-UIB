/* =========================================================
   ZAPATO UIB – Secreto para el proxy firmado de Netlify (Paso 25)
   Uso (dentro de la carpeta backend), en el Paso 26:
     node scripts/secreto-proxy.js
   1. Crea un secreto aleatorio largo.
   2. Lo guarda en backend/.env.produccion (si existe) como PROXY_FIRMA_SECRETO.
   3. Lo copia al portapapeles para pegarlo (Ctrl + V) en la variable
      PROXY_FIRMA_SECRETO de Netlify y de Render.
   ⚠ Nunca se muestra en la terminal. Si ya existe en .env.produccion,
     se vuelve a copiar el mismo (no se cambia).
   ========================================================= */
"use strict";

const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { spawnSync } = require("node:child_process");

const archivo = path.join(__dirname, "..", ".env.produccion");
let secreto = crypto.randomBytes(48).toString("base64url");
let mensaje = "✔ Secreto nuevo creado";

if (fs.existsSync(archivo)) {
  const contenido = fs.readFileSync(archivo, "utf8");
  const actual = contenido.match(/^PROXY_FIRMA_SECRETO=(.+)$/m);
  if (actual && actual[1].trim().length >= 32) {
    secreto = actual[1].trim();
    mensaje = "✔ Se usó el secreto que ya estaba en backend/.env.produccion";
  } else {
    const linea = `PROXY_FIRMA_SECRETO=${secreto}`;
    const nuevo = actual ? contenido.replace(/^PROXY_FIRMA_SECRETO=.*$/m, linea) : `${contenido.replace(/\s*$/, "")}\n${linea}\n`;
    fs.writeFileSync(archivo, nuevo, "utf8");
    mensaje = "✔ Secreto nuevo guardado en backend/.env.produccion";
  }
} else {
  console.log("ℹ No existe backend/.env.produccion: el secreto solo se copia al portapapeles.");
}

// Portapapeles: Windows (clip), Mac (pbcopy) o Linux (xclip)
const comandos = { win32: ["clip"], darwin: ["pbcopy"] }[process.platform] || ["xclip", "-selection", "clipboard"];
const copia = spawnSync(comandos[0], comandos.slice(1), { input: secreto });

console.log(mensaje + " (no se muestra por seguridad).");
if (copia.status === 0) {
  console.log("✔ Copiado al portapapeles: pégalo con Ctrl + V en PROXY_FIRMA_SECRETO de Netlify y de Render.");
} else {
  console.log("✘ No se pudo copiar al portapapeles. Ábrelo desde backend/.env.produccion (sin compartir pantalla).");
}

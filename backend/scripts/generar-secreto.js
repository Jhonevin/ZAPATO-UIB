/* =========================================================
   ZAPATO UIB – Genera JWT_SECRETO y lo guarda en backend/.env
   Uso (dentro de la carpeta backend):
     node scripts/generar-secreto.js
   ⚠ El secreto NUNCA se muestra en la terminal.
   Si ya existe, no lo cambia (cambiarlo cierra todas las sesiones).
   ========================================================= */
"use strict";

const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const archivo = path.join(__dirname, "..", ".env");

if (!fs.existsSync(archivo)) {
  console.error("✘ No existe backend/.env. Cópialo desde .env.example primero.");
  process.exit(1);
}

const contenido = fs.readFileSync(archivo, "utf8");
const lineaActual = contenido.match(/^JWT_SECRETO=(.*)$/m);

if (lineaActual && lineaActual[1].trim().length >= 32) {
  console.log("✔ JWT_SECRETO ya existe en backend/.env (no se cambió).");
  process.exit(0);
}

// 64 bytes aleatorios → 86 caracteres seguros para el .env
const secreto = crypto.randomBytes(64).toString("base64url");
const linea = `JWT_SECRETO=${secreto}`;

const nuevo = lineaActual
  ? contenido.replace(/^JWT_SECRETO=.*$/m, linea)
  : `${contenido.replace(/\s*$/, "")}\n\n# Sesiones (Paso 14): generado con scripts/generar-secreto.js\n${linea}\n`;

fs.writeFileSync(archivo, nuevo, "utf8");
console.log("✔ JWT_SECRETO creado en backend/.env (no se muestra por seguridad).");

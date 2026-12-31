/* =========================================================
   ZAPATO UIB – Elegir el archivo de variables para los scripts (Paso 25)
   Sin nada            → backend/.env             (tu computador)
   Con --produccion    → backend/.env.produccion  (base de datos publicada)
   Ejemplos:
     npm run respaldo                      (copia de tu MySQL local)
     npm run respaldo -- --produccion      (copia de la base publicada)
   ⚠ .env.produccion tiene claves reales: NUNCA se sube a GitHub.
   ========================================================= */
"use strict";

const fs = require("node:fs");
const path = require("node:path");

const produccion = process.argv.includes("--produccion");
const archivo = path.join(__dirname, "..", "..", produccion ? ".env.produccion" : ".env");

if (!fs.existsSync(archivo)) {
  console.error(`✘ No existe backend/${path.basename(archivo)}.`);
  if (produccion) console.error("  Créalo copiando .env.example (sección PRODUCCIÓN). Guía: DESPLIEGUE.md");
  process.exit(1);
}
require("dotenv").config({ path: archivo, quiet: true, override: true });

module.exports = { produccion, archivo: path.basename(archivo) };

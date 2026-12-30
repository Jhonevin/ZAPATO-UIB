/* =========================================================
   ZAPATO UIB – Configuración leída del archivo .env
   Un solo lugar para todas las variables: el resto del código
   usa este objeto y nunca process.env directamente.
   ========================================================= */
"use strict";

const path = require("node:path");

// Variables que deben existir en .env
const OBLIGATORIAS = ["DB_HOST", "DB_USUARIO", "DB_CONTRASENA", "JWT_SECRETO"];

const faltantes = OBLIGATORIAS.filter((nombre) => !process.env[nombre]);
if (faltantes.length > 0) {
  console.error(`✘ Faltan variables en backend/.env: ${faltantes.join(", ")}`);
  console.error("  Copia .env.example como .env y completa los valores.");
  if (faltantes.includes("JWT_SECRETO")) {
    console.error("  Para JWT_SECRETO ejecuta (dentro de backend):  node scripts/generar-secreto.js");
  }
  process.exit(1);
}

// Una clave corta se puede adivinar: mínimo 32 caracteres
if (process.env.JWT_SECRETO.length < 32) {
  console.error("✘ JWT_SECRETO es demasiado corto (mínimo 32 caracteres).");
  console.error("  Bórralo del .env y ejecuta:  node scripts/generar-secreto.js");
  process.exit(1);
}

const config = {
  entorno: process.env.NODE_ENV || "development",
  puerto: Number(process.env.PUERTO) || 3000,

  db: {
    host: process.env.DB_HOST,
    puerto: Number(process.env.DB_PUERTO) || 3306,
    usuario: process.env.DB_USUARIO,
    contrasena: process.env.DB_CONTRASENA,
    nombre: process.env.DB_NOMBRE || "",
    // Opcional: certificado de MySQL para conectar con TLS (cifrado)
    sslCa: process.env.DB_SSL_CA || "",
  },

  // Sesiones (Paso 14): token JWT guardado en una cookie httpOnly
  sesion: {
    secreto: process.env.JWT_SECRETO,
    duracionHoras: 2,
    cookie: "uib_sesion",
  },

  // Páginas que pueden llamar a la API (Live Server del frontend)
  origenesPermitidos: (process.env.CORS_ORIGENES || "http://127.0.0.1:5500,http://localhost:5500")
    .split(",")
    .map((origen) => origen.trim())
    .filter(Boolean),

  // Paso 21: fotos de productos subidas desde el panel
  imagenes: {
    // Carpeta del frontend donde se guardan (Live Server las muestra desde ahí).
    // En producción (Paso 26) se cambia por un almacenamiento en la nube.
    carpeta: process.env.IMAGENES_CARPETA || path.resolve(__dirname, "../../../frontend/assets/productos/subidas"),
    tamanoMaximoMB: 3,
    maximoPorProducto: 6,
  },
};

config.esProduccion = config.entorno === "production";

// MySQL instalado en este mismo computador
config.db.esLocal = ["localhost", "127.0.0.1", "::1"].includes(config.db.host);

module.exports = config;

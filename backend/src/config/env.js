/* =========================================================
   ZAPATO UIB – Configuración leída del archivo .env
   Un solo lugar para todas las variables: el resto del código
   usa este objeto y nunca process.env directamente.
   ========================================================= */
"use strict";

// Variables que deben existir en .env
const OBLIGATORIAS = ["DB_HOST", "DB_USUARIO", "DB_CONTRASENA"];

const faltantes = OBLIGATORIAS.filter((nombre) => !process.env[nombre]);
if (faltantes.length > 0) {
  console.error(`✘ Faltan variables en backend/.env: ${faltantes.join(", ")}`);
  console.error("  Copia .env.example como .env y completa los valores.");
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
    // Vacío hasta el Paso 12 (todavía no existe la base de datos)
    nombre: process.env.DB_NOMBRE || "",
    // Opcional: certificado de MySQL para conectar con TLS (cifrado)
    sslCa: process.env.DB_SSL_CA || "",
  },

  // Páginas que pueden llamar a la API (Live Server del frontend)
  origenesPermitidos: (
    process.env.CORS_ORIGENES || "http://127.0.0.1:5500,http://localhost:5500"
  )
    .split(",")
    .map((origen) => origen.trim())
    .filter(Boolean),
};

config.esProduccion = config.entorno === "production";

// MySQL instalado en este mismo computador
config.db.esLocal = ["localhost", "127.0.0.1", "::1"].includes(config.db.host);

module.exports = config;

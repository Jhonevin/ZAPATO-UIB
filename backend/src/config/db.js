/* =========================================================
   ZAPATO UIB – Conexión con MySQL (pool de conexiones)
   Un "pool" mantiene varias conexiones abiertas y las reutiliza:
   es más rápido y seguro que abrir una conexión por petición.
   ========================================================= */
"use strict";

const fs = require("node:fs");
const mysql = require("mysql2/promise");
const config = require("./env");

/* ---------- Seguridad de la autenticación ----------
   MySQL 8.4 usa "caching_sha2_password". La primera vez que el usuario
   se conecta (o después de reiniciar MySQL), la contraseña viaja cifrada
   con la clave pública RSA del servidor.
   - Con TLS (DB_SSL_CA): todo el canal va cifrado. Es lo recomendado
     y lo OBLIGATORIO en producción.
   - Sin TLS: mysql2 debe pedirle esa clave al servidor. Solo se permite
     en desarrollo y con MySQL en este mismo computador (localhost),
     donde nadie puede interceptar la conexión. */
function opcionesSeguridad() {
  if (config.db.sslCa) {
    return { ssl: { ca: fs.readFileSync(config.db.sslCa) } };
  }
  // Paso 25: TLS verificando el certificado con las autoridades del sistema
  if (config.db.ssl) {
    return { ssl: { minVersion: "TLSv1.2", rejectUnauthorized: true } };
  }
  // MySQL en este mismo computador: nadie puede interceptar la conexión
  // (Paso 25: también al probar el modo producción con npm run produccion-local)
  if (config.db.esLocal) {
    return { allowPublicKeyRetrieval: true };
  }
  return {};
}

const pool = mysql.createPool({
  ...opcionesSeguridad(),
  host: config.db.host,
  port: config.db.puerto,
  user: config.db.usuario,
  password: config.db.contrasena,
  database: config.db.nombre || undefined,
  waitForConnections: true,
  connectionLimit: 10,
  charset: "utf8mb4", // Tildes, ñ y emojis
  timezone: "Z", // Fechas en UTC
});

// Prueba la conexión sin detener el servidor si falla
async function verificarConexion() {
  try {
    const [filas] = await pool.query("SELECT VERSION() AS version");
    return { conectada: true, version: filas[0].version };
  } catch (error) {
    return { conectada: false, motivo: describirError(error) };
  }
}

// Mensajes claros para los errores más comunes (sin mostrar la contraseña)
function describirError(error) {
  const mensajes = {
    ECONNREFUSED: "el servicio MySQL no está encendido o el puerto es incorrecto",
    ER_ACCESS_DENIED_ERROR: "usuario o contraseña incorrectos en backend/.env",
    ER_BAD_DB_ERROR: "la base de datos indicada en DB_NOMBRE no existe",
    ENOTFOUND: "el DB_HOST no existe",
    ETIMEDOUT: "MySQL no respondió a tiempo",
    PUBLIC_KEY_RETRIEVAL_NOT_ALLOWED: "MySQL remoto sin TLS: configura DB_SSL_CA en backend/.env",
    ENOENT: "no se encontró el certificado indicado en DB_SSL_CA",
    HANDSHAKE_SSL_ERROR: "falló la conexión cifrada (TLS): revisa DB_SSL y el host",
    ER_NO_SUCH_TABLE: "falta una tabla: ejecuta los scripts de la carpeta database",
  };
  return mensajes[error.code] || `error ${error.code || "desconocido"}`;
}

async function cerrarConexion() {
  await pool.end();
}

module.exports = { pool, verificarConexion, cerrarConexion };

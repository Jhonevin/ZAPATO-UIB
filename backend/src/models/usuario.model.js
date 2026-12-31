/* =========================================================
   ZAPATO UIB – Modelo de usuarios
   ⚠ contrasena_hash solo sale de aquí para comparar en el
   login; NUNCA se envía al navegador.
   ========================================================= */
"use strict";

const { pool } = require("../config/db");

const PUBLICAS = "id, nombre, correo, rol, activo, sesion_version, creado_en";

// Para el login: incluye el hash
async function buscarPorCorreo(correo) {
  const [[usuario]] = await pool.query(
    `SELECT ${PUBLICAS}, contrasena_hash FROM usuarios WHERE correo = ?`,
    [correo],
  );
  return usuario || null;
}

// Para la sesión: sin el hash
async function buscarPorId(id) {
  const [[usuario]] = await pool.query(`SELECT ${PUBLICAS} FROM usuarios WHERE id = ?`, [id]);
  return usuario || null;
}

async function crear({ nombre, correo, contrasenaHash }) {
  const [resultado] = await pool.query(
    "INSERT INTO usuarios (nombre, correo, contrasena_hash) VALUES (?, ?, ?)",
    [nombre, correo, contrasenaHash],
  );
  return buscarPorId(resultado.insertId);
}

// Paso 23: solo para comprobar la contraseña actual antes de cambiarla
async function hashPorId(id) {
  const [[fila]] = await pool.query("SELECT contrasena_hash FROM usuarios WHERE id = ?", [id]);
  return fila?.contrasena_hash || null;
}

// Cambia la contraseña y sube la versión de sesión (cierra las otras sesiones)
async function cambiarContrasena(id, contrasenaHash) {
  await pool.query(
    "UPDATE usuarios SET contrasena_hash = ?, sesion_version = sesion_version + 1 WHERE id = ?",
    [contrasenaHash, id],
  );
  return buscarPorId(id);
}

module.exports = { buscarPorCorreo, buscarPorId, crear, hashPorId, cambiarContrasena };

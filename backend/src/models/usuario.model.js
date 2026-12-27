/* =========================================================
   ZAPATO UIB – Modelo de usuarios
   ⚠ contrasena_hash solo sale de aquí para comparar en el
   login; NUNCA se envía al navegador.
   ========================================================= */
"use strict";

const { pool } = require("../config/db");

const PUBLICAS = "id, nombre, correo, rol, activo, creado_en";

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

module.exports = { buscarPorCorreo, buscarPorId, crear };

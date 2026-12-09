/* =========================================================
   ZAPATO UIB – Modelo de mensajes de contacto
   ========================================================= */
"use strict";

const { pool } = require("../config/db");

// Guarda el mensaje y devuelve su id
async function guardar({ nombre, correo, asunto, mensaje }) {
  const [resultado] = await pool.query(
    "INSERT INTO mensajes_contacto (nombre, correo, asunto, mensaje) VALUES (?, ?, ?, ?)",
    [nombre, correo, asunto, mensaje],
  );
  return resultado.insertId;
}

module.exports = { guardar };

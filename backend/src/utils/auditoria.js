/* =========================================================
   ZAPATO UIB – Registro de auditoría (Paso 20)
   Guarda quién hizo qué en el panel administrativo.
   Uso:  await registrar(req, "editar", "producto", 5, "precio 189900 → 159900");
   Si se pasa una conexión, queda dentro de la misma transacción.
   ========================================================= */
"use strict";

const { pool } = require("../config/db");

async function registrar(req, accion, entidad, entidadId, detalle = "", conexion = pool) {
  await conexion.query(
    "INSERT INTO auditoria (usuario_id, accion, entidad, entidad_id, detalle, ip) VALUES (?, ?, ?, ?, ?, ?)",
    [req.usuario?.id ?? null, accion, entidad, String(entidadId), String(detalle).slice(0, 255), (req.ip || "").slice(0, 45)],
  );
}

module.exports = { registrar };

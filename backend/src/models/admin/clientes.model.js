/* =========================================================
   ZAPATO UIB – Panel: Clientes
   ⚠ Nunca se consulta ni se envía contrasena_hash.
   Bloquear = activo 0: el cliente no puede iniciar sesión y su
   sesión abierta deja de servir (middlewares/autenticacion.js).
   ========================================================= */
"use strict";

const { pool } = require("../../config/db");
const { paginar, respuestaPaginada, escaparLike } = require("../../utils/paginar");

const RESUMEN_PEDIDOS = `
  (SELECT COUNT(*) FROM pedidos p WHERE p.usuario_id = u.id) AS pedidos,
  (SELECT COALESCE(SUM(p.total), 0) FROM pedidos p WHERE p.usuario_id = u.id AND p.estado <> 'cancelado') AS gastado,
  (SELECT DATE_FORMAT(MAX(p.creado_en), '%Y-%m-%d') FROM pedidos p WHERE p.usuario_id = u.id) AS ultimoPedido`;

async function listar({ q, estado, pagina, limite }) {
  const pag = paginar(pagina, limite);
  const condiciones = ["u.rol = 'cliente'"];
  const valores = [];
  if (estado === "activos") condiciones.push("u.activo = 1");
  if (estado === "bloqueados") condiciones.push("u.activo = 0");
  if (q) {
    condiciones.push("CONCAT_WS(' ', u.nombre, u.correo) LIKE ?");
    valores.push(`%${escaparLike(q)}%`);
  }
  const where = `WHERE ${condiciones.join(" AND ")}`;

  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM usuarios u ${where}`, valores);
  const [filas] = await pool.query(
    `SELECT u.id, u.nombre, u.correo, u.activo, DATE_FORMAT(u.creado_en, '%Y-%m-%d') AS registro, ${RESUMEN_PEDIDOS}
     FROM usuarios u ${where} ORDER BY u.id DESC LIMIT ? OFFSET ?`,
    [...valores, pag.limite, pag.desde],
  );
  return respuestaPaginada(filas.map(normalizar), Number(total), pag);
}

function normalizar(f) {
  return { ...f, activo: Boolean(f.activo), pedidos: Number(f.pedidos), gastado: Number(f.gastado) };
}

async function obtener(id) {
  const [[cliente]] = await pool.query(
    `SELECT u.id, u.nombre, u.correo, u.activo, DATE_FORMAT(u.creado_en, '%Y-%m-%d %H:%i') AS registro, ${RESUMEN_PEDIDOS}
     FROM usuarios u WHERE u.id = ? AND u.rol = 'cliente'`,
    [id],
  );
  if (!cliente) return null;
  const [pedidos] = await pool.query(
    `SELECT numero, DATE_FORMAT(creado_en, '%Y-%m-%d %H:%i') AS fecha, total, estado
     FROM pedidos WHERE usuario_id = ? ORDER BY id DESC LIMIT 20`,
    [id],
  );
  return { ...normalizar(cliente), historial: pedidos };
}

// Solo clientes: un administrador no se bloquea desde aquí
async function cambiarEstado(id, activo) {
  const [r] = await pool.query("UPDATE usuarios SET activo = ? WHERE id = ? AND rol = 'cliente'", [activo, id]);
  if (r.affectedRows === 0) return null;
  const [[c]] = await pool.query("SELECT correo FROM usuarios WHERE id = ?", [id]);
  return c;
}

module.exports = { listar, obtener, cambiarEstado };

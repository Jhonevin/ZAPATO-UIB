/* =========================================================
   ZAPATO UIB – Panel: Auditoría (solo lectura)
   ========================================================= */
"use strict";

const { pool } = require("../../config/db");
const { paginar, respuestaPaginada } = require("../../utils/paginar");

const ENTIDADES = ["producto", "categoria", "pedido", "cliente"];

async function listar({ entidad, pagina, limite }) {
  const pag = paginar(pagina, limite || 20);
  const where = ENTIDADES.includes(entidad) ? "WHERE a.entidad = ?" : "";
  const valores = where ? [entidad] : [];

  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM auditoria a ${where}`, valores);
  const [filas] = await pool.query(
    `SELECT a.id, DATE_FORMAT(a.creado_en, '%Y-%m-%d %H:%i:%s') AS fecha,
            COALESCE(u.nombre, '(usuario eliminado)') AS usuario,
            a.accion, a.entidad, a.entidad_id AS entidadId, a.detalle, a.ip
     FROM auditoria a LEFT JOIN usuarios u ON u.id = a.usuario_id
     ${where} ORDER BY a.id DESC LIMIT ? OFFSET ?`,
    [...valores, pag.limite, pag.desde],
  );
  return respuestaPaginada(filas, Number(total), pag);
}

module.exports = { listar, ENTIDADES };

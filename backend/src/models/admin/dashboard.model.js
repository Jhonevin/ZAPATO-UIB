/* =========================================================
   ZAPATO UIB – Panel: Dashboard (indicadores, gráfico y listas)
   ========================================================= */
"use strict";

const { pool } = require("../../config/db");
const AdminModelo = require("../admin.model");

async function obtener() {
  const [resumen, [ventas], [ultimos], [stockBajo], [top]] = await Promise.all([
    AdminModelo.resumen(),
    // Ventas de los últimos 7 días (incluye los días en 0)
    pool.query(`
      WITH RECURSIVE dias (dia) AS (
        SELECT CURDATE() - INTERVAL 6 DAY
        UNION ALL SELECT dia + INTERVAL 1 DAY FROM dias WHERE dia < CURDATE()
      )
      SELECT DATE_FORMAT(d.dia, '%Y-%m-%d') AS dia,
             COALESCE(SUM(p.total), 0) AS total, COUNT(p.id) AS pedidos
      FROM dias d
      LEFT JOIN pedidos p ON DATE(p.creado_en) = d.dia AND p.estado <> 'cancelado'
      GROUP BY d.dia ORDER BY d.dia`),
    pool.query(`
      SELECT numero, nombre_cliente AS cliente, total, estado,
             DATE_FORMAT(creado_en, '%Y-%m-%d %H:%i') AS fecha
      FROM pedidos ORDER BY id DESC LIMIT 5`),
    pool.query(`
      SELECT p.id, p.nombre, p.referencia,
             CAST(COALESCE(SUM(t.stock), 0) AS UNSIGNED) AS inventario
      FROM productos p LEFT JOIN producto_tallas t ON t.producto_id = p.id
      WHERE p.activo = 1
      GROUP BY p.id HAVING inventario <= 5
      ORDER BY inventario, p.nombre LIMIT 5`),
    pool.query(`
      SELECT id, nombre, referencia, ventas FROM productos
      WHERE ventas > 0 ORDER BY ventas DESC, id LIMIT 5`),
  ]);

  return {
    resumen,
    ventas7dias: ventas.map((v) => ({ dia: v.dia, total: Number(v.total), pedidos: Number(v.pedidos) })),
    ultimosPedidos: ultimos,
    stockBajo: stockBajo.map((s) => ({ ...s, inventario: Number(s.inventario) })),
    masVendidos: top,
  };
}

module.exports = { obtener };

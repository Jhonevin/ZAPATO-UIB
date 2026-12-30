/* =========================================================
   ZAPATO UIB – Panel: Reportes (Paso 22)
   Todo se calcula en MySQL para el rango de fechas elegido.
   Los pedidos cancelados NO cuentan como venta.
   ========================================================= */
"use strict";

const { pool } = require("../../config/db");

const EN_RANGO = "DATE(p.creado_en) BETWEEN ? AND ?";
const VENDIDO = "p.estado <> 'cancelado'";

async function generar(desde, hasta) {
  const r = [desde, hasta];
  const [
    [[resumen]],
    [porDia],
    [porEstado],
    [porPago],
    [productos],
    [clientes],
    [[nuevos]],
    [listaNuevos],
    [stockBajo],
  ] = await Promise.all([
    pool.query(
      `SELECT COUNT(*) AS pedidos,
              COALESCE(SUM(p.total), 0) AS ventas,
              COALESCE(SUM(p.descuento), 0) AS descuentos,
              COALESCE(SUM(p.costo_envio), 0) AS envios,
              (SELECT COALESCE(SUM(d.cantidad), 0) FROM pedido_detalle d JOIN pedidos p ON p.id = d.pedido_id
                WHERE ${EN_RANGO} AND ${VENDIDO}) AS unidades,
              (SELECT COUNT(*) FROM pedidos p WHERE ${EN_RANGO} AND p.estado = 'cancelado') AS cancelados
       FROM pedidos p WHERE ${EN_RANGO} AND ${VENDIDO}`,
      [...r, ...r, ...r],
    ),
    // Un registro por día del rango (incluye los días sin ventas)
    pool.query(
      `WITH RECURSIVE dias (dia) AS (
         SELECT CAST(? AS DATE) UNION ALL SELECT dia + INTERVAL 1 DAY FROM dias WHERE dia < ?
       )
       SELECT DATE_FORMAT(d.dia, '%Y-%m-%d') AS dia, COUNT(p.id) AS pedidos, COALESCE(SUM(p.total), 0) AS ventas
       FROM dias d LEFT JOIN pedidos p ON DATE(p.creado_en) = d.dia AND ${VENDIDO}
       GROUP BY d.dia ORDER BY d.dia`,
      r,
    ),
    pool.query(
      `SELECT p.estado, COUNT(*) AS pedidos, COALESCE(SUM(p.total), 0) AS total
       FROM pedidos p WHERE ${EN_RANGO} GROUP BY p.estado`,
      r,
    ),
    pool.query(
      `SELECT p.metodo_pago AS pago, COUNT(*) AS pedidos, COALESCE(SUM(p.total), 0) AS total
       FROM pedidos p WHERE ${EN_RANGO} AND ${VENDIDO} GROUP BY p.metodo_pago`,
      r,
    ),
    pool.query(
      `SELECT d.producto_id AS id, MAX(d.nombre_producto) AS nombre, MAX(pr.referencia) AS referencia,
              SUM(d.cantidad) AS unidades, SUM(d.cantidad * d.precio_unitario) AS ingresos
       FROM pedido_detalle d
       JOIN pedidos p ON p.id = d.pedido_id
       JOIN productos pr ON pr.id = d.producto_id
       WHERE ${EN_RANGO} AND ${VENDIDO}
       GROUP BY d.producto_id ORDER BY unidades DESC, ingresos DESC LIMIT 10`,
      r,
    ),
    pool.query(
      `SELECT u.id, u.nombre, u.correo, COUNT(p.id) AS pedidos, SUM(p.total) AS total
       FROM pedidos p JOIN usuarios u ON u.id = p.usuario_id
       WHERE ${EN_RANGO} AND ${VENDIDO}
       GROUP BY u.id ORDER BY total DESC LIMIT 10`,
      r,
    ),
    pool.query("SELECT COUNT(*) AS total FROM usuarios WHERE rol = 'cliente' AND DATE(creado_en) BETWEEN ? AND ?", r),
    pool.query(
      `SELECT nombre, correo, DATE_FORMAT(creado_en, '%Y-%m-%d') AS registro
       FROM usuarios WHERE rol = 'cliente' AND DATE(creado_en) BETWEEN ? AND ? ORDER BY id DESC LIMIT 10`,
      r,
    ),
    // El stock es "hoy" (no depende del rango)
    pool.query(
      `SELECT p.id, p.nombre, p.referencia,
              CAST(COALESCE(SUM(t.stock), 0) AS UNSIGNED) AS inventario
       FROM productos p LEFT JOIN producto_tallas t ON t.producto_id = p.id
       WHERE p.activo = 1 GROUP BY p.id HAVING inventario <= 5 ORDER BY inventario, p.nombre`,
    ),
  ]);

  const num = (v) => Number(v) || 0;
  const pedidos = num(resumen.pedidos);
  const ventas = num(resumen.ventas);
  return {
    desde,
    hasta,
    resumen: {
      ventas,
      pedidos,
      ticketPromedio: pedidos ? Math.round(ventas / pedidos) : 0,
      unidades: num(resumen.unidades),
      descuentos: num(resumen.descuentos),
      envios: num(resumen.envios),
      cancelados: num(resumen.cancelados),
      clientesNuevos: num(nuevos.total),
    },
    porDia: porDia.map((d) => ({ dia: d.dia, pedidos: num(d.pedidos), ventas: num(d.ventas) })),
    porEstado: porEstado.map((e) => ({ estado: e.estado, pedidos: num(e.pedidos), total: num(e.total) })),
    porPago: porPago.map((e) => ({ pago: e.pago, pedidos: num(e.pedidos), total: num(e.total) })),
    productos: productos.map((x) => ({ ...x, unidades: num(x.unidades), ingresos: num(x.ingresos) })),
    clientes: clientes.map((x) => ({ ...x, pedidos: num(x.pedidos), total: num(x.total) })),
    clientesNuevos: listaNuevos,
    stockBajo: stockBajo.map((x) => ({ ...x, inventario: num(x.inventario) })),
  };
}

module.exports = { generar };

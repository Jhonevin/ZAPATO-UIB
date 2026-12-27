/* =========================================================
   ZAPATO UIB – Controlador del panel de administración
   Solo llega aquí un usuario con rol "admin"
   (lo garantizan requiereSesion + requiereAdmin en la ruta).
   ========================================================= */
"use strict";

const AdminModelo = require("../models/admin.model");

// GET /api/admin/resumen
async function obtenerResumen(req, res) {
  const r = await AdminModelo.resumen();
  res.json({
    ok: true,
    datos: {
      productos: { activos: r.productos_activos, agotados: r.productos_agotados, stockBajo: r.productos_stock_bajo },
      usuarios: { clientes: r.clientes, administradores: r.administradores },
      pedidos: { total: r.pedidos, pendientes: r.pedidos_pendientes, ventas: r.ventas_total },
      mensajes: { total: r.mensajes, sinLeer: r.mensajes_sin_leer },
    },
  });
}

module.exports = { obtenerResumen };

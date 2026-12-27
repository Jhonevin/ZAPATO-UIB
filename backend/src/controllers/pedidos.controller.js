/* =========================================================
   ZAPATO UIB – Controlador de pedidos (requiere sesión)
   ========================================================= */
"use strict";

const { matchedData } = require("express-validator");
const PedidoModelo = require("../models/pedido.model");

// POST /api/pedidos → crea el pedido con el carrito guardado en MySQL
async function crearPedido(req, res) {
  const datos = matchedData(req, { locations: ["body"] });
  try {
    const pedido = await PedidoModelo.crear(req.usuario.id, datos);
    res.status(201).json({ ok: true, mensaje: "¡Pedido confirmado!", datos: pedido });
  } catch (error) {
    if (error instanceof PedidoModelo.ErrorPedido) {
      return res.status(error.estado).json({ ok: false, mensaje: error.message });
    }
    throw error;
  }
}

// GET /api/pedidos → mis pedidos
async function misPedidos(req, res) {
  res.json({ ok: true, datos: await PedidoModelo.listarDeUsuario(req.usuario.id) });
}

// GET /api/pedidos/:numero → detalle (solo el dueño o un admin)
async function verPedido(req, res) {
  const { numero } = matchedData(req, { locations: ["params"] });
  const pedido = await PedidoModelo.buscarPorNumero(numero, req.usuario);
  if (!pedido) return res.status(404).json({ ok: false, mensaje: "Pedido no encontrado." });
  res.json({ ok: true, datos: pedido });
}

module.exports = { crearPedido, misPedidos, verPedido };

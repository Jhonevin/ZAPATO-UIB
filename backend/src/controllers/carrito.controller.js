/* =========================================================
   ZAPATO UIB – Controlador del carrito (requiere sesión)
   Cada respuesta devuelve el carrito COMPLETO y actualizado,
   así el navegador siempre muestra lo que hay en MySQL.
   ========================================================= */
"use strict";

const { matchedData } = require("express-validator");
const CarritoModelo = require("../models/carrito.model");

function formatear(filas) {
  const items = filas.map((f) => ({
    lineaId: f.id,
    id: f.producto_id,
    nombre: f.nombre,
    referencia: f.referencia,
    talla: f.talla,
    color: f.color,
    cantidad: f.cantidad,
    stockTalla: Number(f.stock_talla),
    precioUnitario: f.precio_oferta ?? f.precio,
  }));
  return { items, unidades: items.reduce((s, i) => s + i.cantidad, 0) };
}

async function responderCarrito(req, res, extra = {}, estado = 200) {
  const filas = await CarritoModelo.listar(req.usuario.id);
  res.status(estado).json({ ok: true, ...extra, datos: formatear(filas) });
}

function siError(res, resultado) {
  if (!resultado?.error) return false;
  res.status(resultado.error).json({ ok: false, mensaje: resultado.mensaje });
  return true;
}

// GET /api/carrito
async function verCarrito(req, res) {
  await responderCarrito(req, res);
}

// POST /api/carrito
async function agregar(req, res) {
  const datos = matchedData(req, { locations: ["body"] });
  const r = await CarritoModelo.agregar(req.usuario.id, datos);
  if (siError(res, r)) return;

  const mensaje =
    r.agregadas === 0
      ? `Ya tienes en el carrito todas las unidades disponibles de la talla ${datos.talla} (${r.stock}).`
      : `Agregado al carrito: ${r.agregadas} ${r.agregadas === 1 ? "unidad" : "unidades"}.`;
  await responderCarrito(req, res, { agregadas: r.agregadas, mensaje }, r.agregadas > 0 ? 201 : 200);
}

// PATCH /api/carrito/:id   { cantidad } o { talla }
async function cambiar(req, res) {
  const { id, cantidad, talla } = matchedData(req);
  const r =
    cantidad !== undefined
      ? await CarritoModelo.cambiarCantidad(req.usuario.id, id, cantidad)
      : await CarritoModelo.cambiarTalla(req.usuario.id, id, talla);
  if (siError(res, r)) return;

  const mensaje = r.limitado ? `Solo hay ${r.cantidad} unidades disponibles de esa talla.` : undefined;
  await responderCarrito(req, res, { mensaje });
}

// DELETE /api/carrito/:id
async function eliminar(req, res) {
  const { id } = matchedData(req, { locations: ["params"] });
  await CarritoModelo.eliminar(req.usuario.id, id);
  await responderCarrito(req, res);
}

// DELETE /api/carrito
async function vaciar(req, res) {
  await CarritoModelo.vaciar(req.usuario.id);
  await responderCarrito(req, res);
}

// POST /api/carrito/fusionar   { items: [...] } → suma el carrito del navegador
async function fusionar(req, res) {
  const { items } = matchedData(req, { locations: ["body"] });
  let agregadas = 0;
  for (const item of items) {
    const r = await CarritoModelo.agregar(req.usuario.id, item);
    if (!r.error) agregadas += r.agregadas;
  }
  await responderCarrito(req, res, { agregadas });
}

module.exports = { verCarrito, agregar, cambiar, eliminar, vaciar, fusionar };

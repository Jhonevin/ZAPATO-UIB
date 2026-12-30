/* =========================================================
   ZAPATO UIB – Controlador del panel de administración
   Solo llega aquí un usuario con rol "admin"
   (lo garantizan requiereSesion + requiereAdmin en la ruta).
   Toda acción que cambia datos queda en la tabla auditoria.
   ========================================================= */
"use strict";

const { matchedData } = require("express-validator");
const AdminModelo = require("../models/admin.model");
const Dashboard = require("../models/admin/dashboard.model");
const Productos = require("../models/admin/productos.model");
const Categorias = require("../models/admin/categorias.model");
const Pedidos = require("../models/admin/pedidos.model");
const Clientes = require("../models/admin/clientes.model");
const Auditoria = require("../models/admin/auditoria.model");
const Imagenes = require("../models/admin/imagenes.model");
const Reportes = require("../models/admin/reportes.model");
const { ErrorImagen } = require("../services/almacenamiento");
const PedidoModelo = require("../models/pedido.model");
const { registrar } = require("../utils/auditoria");

const filtros = (req) => matchedData(req, { locations: ["query"] });
const datos = (req) => matchedData(req, { locations: ["body"] });
const parametros = (req) => matchedData(req, { locations: ["params"] });
const noEncontrado = (res, que) => res.status(404).json({ ok: false, mensaje: `${que} no encontrado.` });

/* ---------- Resumen y dashboard ---------- */
// GET /api/admin/resumen (Paso 15, se mantiene)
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

// GET /api/admin/dashboard
async function obtenerDashboard(req, res) {
  res.json({ ok: true, datos: await Dashboard.obtener() });
}

/* ---------- Productos ---------- */
async function listarProductos(req, res) {
  res.json({ ok: true, datos: await Productos.listar(filtros(req)) });
}

async function verProducto(req, res) {
  const producto = await Productos.obtener(parametros(req).id);
  if (!producto) return noEncontrado(res, "Producto");
  res.json({ ok: true, datos: producto });
}

async function opcionesProducto(req, res) {
  const [categorias, imagenes] = await Promise.all([Categorias.listar(), Productos.imagenesDisponibles()]);
  res.json({ ok: true, datos: { categorias, imagenes } });
}

async function guardarProducto(req, res) {
  const { id } = parametros(req);
  try {
    const r = await Productos.guardar(datos(req), id || null);
    await registrar(req, id ? "editar" : "crear", "producto", r.id, r.cambios);
    res.status(id ? 200 : 201).json({
      ok: true,
      mensaje: id ? "Producto actualizado." : "Producto creado.",
      datos: await Productos.obtener(r.id),
    });
  } catch (error) {
    if (error instanceof Productos.ErrorProducto) {
      return res.status(error.estado).json({
        ok: false,
        mensaje: error.message,
        errores: error.campo ? [{ campo: error.campo, mensaje: error.message }] : undefined,
      });
    }
    throw error;
  }
}

async function estadoProducto(req, res) {
  const { activo } = datos(req);
  const p = await Productos.cambiarEstado(parametros(req).id, activo);
  if (!p) return noEncontrado(res, "Producto");
  await registrar(req, activo ? "activar" : "desactivar", "producto", parametros(req).id, `${p.referencia} · ${p.nombre}`);
  res.json({ ok: true, mensaje: activo ? "Producto visible en la tienda." : "Producto oculto de la tienda." });
}

/* ---------- Fotos de un producto (Paso 21) ---------- */
function errorFotos(res, error) {
  if (error instanceof Imagenes.ErrorImagenes || error instanceof ErrorImagen) {
    return res.status(error.estado).json({ ok: false, mensaje: error.message });
  }
  throw error;
}

async function listarFotos(req, res) {
  res.json({ ok: true, datos: await Imagenes.listar(parametros(req).id) });
}

async function subirFotos(req, res) {
  const { id } = parametros(req);
  if (!req.files?.length) return res.status(400).json({ ok: false, mensaje: "Elige al menos una foto." });
  try {
    const n = await Imagenes.agregar(id, req.files);
    await registrar(req, "subir-foto", "producto", id, `${n} foto(s) nueva(s)`);
    res.status(201).json({ ok: true, mensaje: n === 1 ? "Foto subida." : `${n} fotos subidas.`, datos: await Imagenes.listar(id) });
  } catch (error) {
    return errorFotos(res, error);
  }
}

async function ordenarFotos(req, res) {
  const { id } = parametros(req);
  try {
    await Imagenes.ordenar(id, datos(req).ids);
    await registrar(req, "ordenar-fotos", "producto", id, `principal: foto #${datos(req).ids[0]}`);
    res.json({ ok: true, mensaje: "Orden de fotos guardado.", datos: await Imagenes.listar(id) });
  } catch (error) {
    return errorFotos(res, error);
  }
}

async function eliminarFoto(req, res) {
  const { id, imagenId } = parametros(req);
  try {
    const url = await Imagenes.eliminar(id, imagenId);
    await registrar(req, "eliminar-foto", "producto", id, url.split("/").pop());
    res.json({ ok: true, mensaje: "Foto eliminada.", datos: await Imagenes.listar(id) });
  } catch (error) {
    return errorFotos(res, error);
  }
}

/* ---------- Categorías ---------- */
async function listarCategorias(req, res) {
  res.json({ ok: true, datos: await Categorias.listar() });
}

async function crearCategoria(req, res) {
  const d = datos(req);
  const r = await Categorias.crear({ nombre: d.nombre, orden: d.orden ?? 0 });
  if (!r) {
    return res.status(409).json({
      ok: false,
      mensaje: "Ya existe una categoría con ese nombre.",
      errores: [{ campo: "nombre", mensaje: "Ya existe una categoría con ese nombre." }],
    });
  }
  await registrar(req, "crear", "categoria", r.id, `${d.nombre} (${r.slug})`);
  res.status(201).json({ ok: true, mensaje: "Categoría creada.", datos: await Categorias.listar() });
}

async function editarCategoria(req, res) {
  const { id } = parametros(req);
  const d = datos(req);
  if (!(await Categorias.editar(id, { nombre: d.nombre, orden: d.orden ?? 0 }))) return noEncontrado(res, "Categoría");
  await registrar(req, "editar", "categoria", id, `${d.nombre} · orden ${d.orden ?? 0}`);
  res.json({ ok: true, mensaje: "Categoría actualizada.", datos: await Categorias.listar() });
}

async function estadoCategoria(req, res) {
  const { id } = parametros(req);
  const { activo } = datos(req);
  const c = await Categorias.cambiarEstado(id, activo);
  if (!c) return noEncontrado(res, "Categoría");
  await registrar(req, activo ? "activar" : "desactivar", "categoria", id, c.nombre);
  res.json({
    ok: true,
    mensaje: activo ? "Categoría activada." : "Categoría desactivada: sus productos ya no se muestran en la tienda.",
    datos: await Categorias.listar(),
  });
}

/* ---------- Pedidos ---------- */
async function listarPedidos(req, res) {
  res.json({ ok: true, datos: await Pedidos.listar(filtros(req)) });
}

async function verPedido(req, res) {
  const pedido = await PedidoModelo.buscarPorNumero(parametros(req).numero, req.usuario);
  if (!pedido) return noEncontrado(res, "Pedido");
  res.json({ ok: true, datos: { ...pedido, siguientes: Pedidos.SIGUIENTES[pedido.estado] } });
}

async function estadoPedido(req, res) {
  try {
    const r = await Pedidos.cambiarEstado(req, parametros(req).numero, datos(req).estado);
    res.json({ ok: true, mensaje: `Pedido ${r.numero} ahora está "${r.estado}".`, datos: r });
  } catch (error) {
    if (error instanceof Pedidos.ErrorEstado) {
      return res.status(error.estado).json({ ok: false, mensaje: error.message });
    }
    throw error;
  }
}

/* ---------- Clientes ---------- */
async function listarClientes(req, res) {
  res.json({ ok: true, datos: await Clientes.listar(filtros(req)) });
}

async function verCliente(req, res) {
  const cliente = await Clientes.obtener(parametros(req).id);
  if (!cliente) return noEncontrado(res, "Cliente");
  res.json({ ok: true, datos: cliente });
}

async function estadoCliente(req, res) {
  const { id } = parametros(req);
  const { activo } = datos(req);
  const c = await Clientes.cambiarEstado(id, activo);
  if (!c) return noEncontrado(res, "Cliente");
  await registrar(req, activo ? "desbloquear" : "bloquear", "cliente", id, c.correo);
  res.json({ ok: true, mensaje: activo ? "Cliente desbloqueado." : "Cliente bloqueado: ya no puede iniciar sesión." });
}

/* ---------- Reportes (Paso 22) ---------- */
// GET /api/admin/reportes?desde=AAAA-MM-DD&hasta=AAAA-MM-DD
async function verReportes(req, res) {
  const { desde, hasta } = filtros(req);
  res.json({ ok: true, datos: await Reportes.generar(desde, hasta) });
}

/* ---------- Auditoría ---------- */
async function listarAuditoria(req, res) {
  res.json({ ok: true, datos: await Auditoria.listar(filtros(req)) });
}

module.exports = {
  obtenerResumen,
  obtenerDashboard,
  listarProductos,
  verProducto,
  opcionesProducto,
  guardarProducto,
  estadoProducto,
  listarFotos,
  subirFotos,
  ordenarFotos,
  eliminarFoto,
  listarCategorias,
  crearCategoria,
  editarCategoria,
  estadoCategoria,
  listarPedidos,
  verPedido,
  estadoPedido,
  listarClientes,
  verCliente,
  estadoCliente,
  listarAuditoria,
  verReportes,
};

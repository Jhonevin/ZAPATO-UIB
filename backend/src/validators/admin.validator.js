/* =========================================================
   ZAPATO UIB – Validación de los formularios del panel
   Mismas reglas que js/admin/*.js; aquí es donde se hacen cumplir.
   ========================================================= */
"use strict";

const { body, param, query } = require("express-validator");
const { ESTADOS } = require("../models/admin/pedidos.model");
const { ENTIDADES } = require("../models/admin/auditoria.model");

// Claves de color que entiende la tienda (filtros y muestras en js/catalogo.js)
const COLORES = { negro: "#0D0D0D", blanco: "#FFFFFF", marron: "#6B3E26", beige: "#D9C3A5", rosado: "#E8A5B5" };
const NOMBRES_COLOR = { negro: "Negro", blanco: "Blanco", marron: "Marrón", beige: "Beige", rosado: "Rosado" };

const id = (nombre = "id") => param(nombre).isInt({ min: 1 }).withMessage("Identificador inválido.").toInt();
const busqueda = [
  query("q").optional().isString().trim().isLength({ max: 60 }).withMessage("Búsqueda demasiado larga."),
  query("pagina").optional().isInt({ min: 1, max: 1000 }).toInt(),
  query("limite").optional().isInt({ min: 1, max: 50 }).toInt(),
];
const estadoActivo = [body("activo").isBoolean({ strict: true }).withMessage("activo debe ser true o false.")];

/* ---------- Productos ---------- */
const reglasListarProductos = [
  ...busqueda,
  query("estado").optional().isIn(["todos", "activos", "inactivos", "agotados", "stock-bajo"]),
  query("categoria").optional({ values: "falsy" }).isInt({ min: 1 }).toInt(),
];

const reglasProducto = [
  body("referencia").isString().withMessage("Escribe la referencia.").trim().toUpperCase().matches(/^[A-Z0-9-]{3,20}$/)
    .withMessage("Referencia de 3 a 20 caracteres: letras, números y guiones (ej: UIB-H005)."),
  body("nombre").isString().withMessage("Escribe el nombre.").trim().isLength({ min: 3, max: 80 }).withMessage("El nombre debe tener entre 3 y 80 caracteres."),
  body("descripcion").isString().withMessage("Escribe la descripción.").trim().isLength({ min: 10, max: 1000 }).withMessage("La descripción debe tener entre 10 y 1000 caracteres."),
  body("genero").isIn(["hombre", "mujer"]).withMessage("Elige hombre o mujer."),
  body("categoriaId").isInt({ min: 1 }).withMessage("Elige una categoría.").toInt(),
  body("precio").isInt({ min: 1000, max: 20000000 }).withMessage("Precio entre $1.000 y $20.000.000, sin puntos.").toInt(),
  body("precioOferta")
    .optional({ values: "falsy" })
    .isInt({ min: 1000 }).withMessage("La oferta debe ser un número sin puntos.").toInt()
    .custom((v, { req }) => v < Number(req.body.precio)).withMessage("El precio de oferta debe ser menor que el precio normal."),
  body("nuevo").isBoolean({ strict: true }).withMessage("Valor no válido."),
  body("destacado").isBoolean({ strict: true }).withMessage("Valor no válido."),
  body("activo").isBoolean({ strict: true }).withMessage("Valor no válido."),
  body("tallas").isArray({ min: 1, max: 21 }).withMessage("Agrega al menos una talla."),
  body("tallas.*.talla").isInt({ min: 30, max: 50 }).withMessage("Las tallas van de 30 a 50.").toInt(),
  body("tallas.*.stock").isInt({ min: 0, max: 9999 }).withMessage("El stock va de 0 a 9999.").toInt(),
  body("tallas").custom((t) => new Set(t.map((x) => Number(x.talla))).size === t.length).withMessage("Hay tallas repetidas."),
  body("colores").isArray({ min: 1, max: 5 }).withMessage("Elige al menos un color."),
  body("colores.*").isIn(Object.keys(COLORES)).withMessage("Color no válido."),
  body("colores").customSanitizer((lista) =>
    [...new Set(lista)].map((c) => ({ color: c, nombre: NOMBRES_COLOR[c], hex: COLORES[c] })),
  ),
];

// Foto principal: al crear se elige una (las demás se suben después);
// al editar, las fotos se manejan en la galería (Paso 21)
const RUTA_FOTO = /^assets\/productos\/(subidas\/\d+\/[a-f0-9]{24}|[a-z0-9-]+)\.(webp|jpg|jpeg|png)$/;
const reglasCrearProducto = [
  ...reglasProducto,
  body("imagen").isString().withMessage("Elige una foto de la lista.").matches(RUTA_FOTO).withMessage("Elige una foto de la lista."),
];
const reglasEditarProducto = [
  ...reglasProducto,
  body("imagen").optional({ values: "falsy" }).isString().matches(RUTA_FOTO).withMessage("Foto no válida."),
];

/* ---------- Fotos (Paso 21) ---------- */
const reglasOrdenFotos = [
  body("ids").isArray({ min: 1, max: 6 }).withMessage("Envía la lista de fotos."),
  body("ids.*").isInt({ min: 1 }).withMessage("Foto no válida.").toInt(),
];

/* ---------- Categorías ---------- */
const reglasCategoria = [
  body("nombre").isString().withMessage("Escribe el nombre.").trim().isLength({ min: 3, max: 40 }).withMessage("El nombre debe tener entre 3 y 40 caracteres.")
    .matches(/^[\p{L}0-9 &-]+$/u).withMessage("Solo letras, números, espacios, & y guiones."),
  body("orden").optional().isInt({ min: 0, max: 99 }).withMessage("El orden va de 0 a 99.").toInt(),
];

/* ---------- Pedidos ---------- */
const numero = param("numero").matches(/^UIB-\d{8}-\d{4,}$/).withMessage("Número de pedido inválido.");
const reglasListarPedidos = [...busqueda, query("estado").optional().isIn(["todos", ...ESTADOS])];
const reglasEstadoPedido = [numero, body("estado").isIn(ESTADOS).withMessage("Estado no válido.")];

/* ---------- Reportes (Paso 22) ---------- */
const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const fechaValida = (v) => FECHA.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`)) && new Date(`${v}T00:00:00Z`).toISOString().startsWith(v);
const reglasReportes = [
  query("desde").custom(fechaValida).withMessage("Fecha inicial inválida (AAAA-MM-DD)."),
  query("hasta").custom(fechaValida).withMessage("Fecha final inválida (AAAA-MM-DD).")
    .custom((hasta, { req }) => hasta >= req.query.desde).withMessage("La fecha final debe ser igual o posterior a la inicial.")
    .custom((hasta, { req }) => (Date.parse(hasta) - Date.parse(req.query.desde)) / 86400000 <= 366)
    .withMessage("El rango máximo es de 1 año."),
];

/* ---------- Clientes y auditoría ---------- */
const reglasListarClientes = [...busqueda, query("estado").optional().isIn(["todos", "activos", "bloqueados"])];
const reglasListarAuditoria = [...busqueda, query("entidad").optional().isIn(["todas", ...ENTIDADES])];

module.exports = {
  id,
  estadoActivo,
  numero,
  reglasListarProductos,
  reglasCrearProducto,
  reglasEditarProducto,
  reglasOrdenFotos,
  reglasCategoria,
  reglasListarPedidos,
  reglasEstadoPedido,
  reglasListarClientes,
  reglasListarAuditoria,
  reglasReportes,
  COLORES,
};

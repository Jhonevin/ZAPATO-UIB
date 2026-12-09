/* =========================================================
   ZAPATO UIB – Controlador de productos
   Recibe los filtros ya validados, pide los datos al modelo
   y les da la forma JSON que usará el frontend (Paso 16).
   ========================================================= */
"use strict";

const { matchedData } = require("express-validator");
const ProductoModelo = require("../models/producto.model");
const ErrorApp = require("../utils/ErrorApp");

const LIMITE_POR_DEFECTO = 6;

// Fila de MySQL → objeto para el frontend (nombres en camelCase)
function formatear(fila) {
  const precioOferta = fila.precio_oferta ?? null;
  return {
    id: fila.id,
    referencia: fila.referencia,
    nombre: fila.nombre,
    slug: fila.slug,
    genero: fila.genero,
    categoria: fila.categoria,
    categoriaNombre: fila.categoria_nombre,
    precio: fila.precio,
    precioOferta,
    descuento: precioOferta ? Math.round((1 - precioOferta / fila.precio) * 100) : 0,
    nuevo: Boolean(fila.es_nuevo),
    destacado: Boolean(fila.destacado),
    ventas: fila.ventas,
    fechaPublicacion: fila.fecha_publicacion,
    inventario: Number(fila.inventario),
    tallas: fila.tallas ? fila.tallas.split(",").map(Number) : [],
    colores: fila.colores ? fila.colores.split(",") : [],
    imagen: fila.imagen,
  };
}

// GET /api/productos
async function listarProductos(req, res) {
  // Solo los parámetros validados (cualquier otro se ignora)
  const datos = matchedData(req, { locations: ["query"] });
  const pagina = datos.pagina ?? 1;
  const limite = datos.limite ?? LIMITE_POR_DEFECTO;

  const { filas, total } = await ProductoModelo.listar(datos, { orden: datos.orden, pagina, limite });

  res.json({
    ok: true,
    datos: filas.map(formatear),
    paginacion: { pagina, limite, total, paginas: Math.ceil(total / limite) },
  });
}

// GET /api/productos/:id
async function obtenerProducto(req, res) {
  const { id } = matchedData(req, { locations: ["params"] });
  const producto = await ProductoModelo.buscarPorId(id);

  // Express 5 lleva este error a manejoErrores.js → 404 en JSON
  if (!producto) throw new ErrorApp("Producto no encontrado.", 404);

  res.json({
    ok: true,
    datos: {
      ...formatear(producto),
      descripcion: producto.descripcion,
      tallas: producto.detalleTallas,
      colores: producto.detalleColores,
      imagenes: producto.imagenes,
    },
  });
}

module.exports = { listarProductos, obtenerProducto };

/* =========================================================
   ZAPATO UIB – Panel: fotos de un producto (Paso 21)
   orden 1 = foto principal (la que se ve en las tarjetas de la tienda).
   ========================================================= */
"use strict";

const { pool } = require("../../config/db");
const config = require("../../config/env");
const Almacenamiento = require("../../services/almacenamiento");

class ErrorImagenes extends Error {
  constructor(estado, mensaje) {
    super(mensaje);
    this.estado = estado;
  }
}

async function listar(productoId) {
  const [filas] = await pool.query(
    "SELECT id, url, texto_alt AS alt, orden FROM producto_imagenes WHERE producto_id = ? ORDER BY orden",
    [productoId],
  );
  return filas.map((f) => ({ ...f, miniatura: f.url.includes("/subidas/") ? f.url.replace(/\.webp$/, "-400.webp") : f.url }));
}

async function nombreProducto(productoId) {
  const [[p]] = await pool.query("SELECT nombre FROM productos WHERE id = ?", [productoId]);
  if (!p) throw new ErrorImagenes(404, "Producto no encontrado.");
  return p.nombre;
}

// Guarda los archivos y sus rutas. Si algo falla, borra lo que alcanzó a guardar.
async function agregar(productoId, archivos) {
  const nombre = await nombreProducto(productoId);
  const actuales = await listar(productoId);
  const maximo = config.imagenes.maximoPorProducto;
  if (actuales.length + archivos.length > maximo) {
    throw new ErrorImagenes(400, `Un producto puede tener máximo ${maximo} fotos (ya tiene ${actuales.length}).`);
  }

  const guardadas = [];
  try {
    for (const archivo of archivos) {
      guardadas.push(await Almacenamiento.guardar(archivo.buffer, productoId, archivo.originalname));
    }
    let orden = Math.max(0, ...actuales.map((a) => a.orden));
    await pool.query("INSERT INTO producto_imagenes (producto_id, url, texto_alt, orden) VALUES ?", [
      guardadas.map((url, i) => [productoId, url, `${nombre} – foto ${actuales.length + i + 1}`.slice(0, 150), ++orden]),
    ]);
  } catch (error) {
    await Promise.all(guardadas.map((url) => Almacenamiento.eliminar(url)));
    throw error;
  }
  return guardadas.length;
}

/**
 * Nuevo orden: ids en el orden deseado (el primero queda como principal).
 * Se hace en dos pasos dentro de una transacción para no chocar con
 * la regla UNIQUE (producto_id, orden).
 */
async function ordenar(productoId, ids) {
  const conexion = await pool.getConnection();
  try {
    await conexion.beginTransaction();
    const [filas] = await conexion.query("SELECT id FROM producto_imagenes WHERE producto_id = ? FOR UPDATE", [productoId]);
    const existentes = filas.map((f) => f.id).sort((a, b) => a - b);
    if (existentes.length !== ids.length || [...ids].sort((a, b) => a - b).some((id, i) => id !== existentes[i])) {
      throw new ErrorImagenes(400, "La lista de fotos no coincide con las del producto. Recarga e intenta de nuevo.");
    }
    await conexion.query("UPDATE producto_imagenes SET orden = orden + 100 WHERE producto_id = ?", [productoId]);
    for (const [i, id] of ids.entries()) {
      await conexion.query("UPDATE producto_imagenes SET orden = ? WHERE id = ?", [i + 1, id]);
    }
    await conexion.commit();
  } catch (error) {
    await conexion.rollback();
    throw error;
  } finally {
    conexion.release();
  }
}

async function eliminar(productoId, imagenId) {
  const conexion = await pool.getConnection();
  let url;
  try {
    await conexion.beginTransaction();
    const [filas] = await conexion.query(
      "SELECT id, url FROM producto_imagenes WHERE producto_id = ? ORDER BY orden FOR UPDATE",
      [productoId],
    );
    const foto = filas.find((f) => f.id === imagenId);
    if (!foto) throw new ErrorImagenes(404, "Foto no encontrada.");
    if (filas.length === 1) throw new ErrorImagenes(409, "El producto debe tener al menos una foto. Sube otra antes de borrar esta.");

    url = foto.url;
    await conexion.query("DELETE FROM producto_imagenes WHERE id = ?", [imagenId]);
    // Se renumeran (1, 2, 3…): si se borró la principal, la siguiente pasa a ser principal
    const restantes = filas.filter((f) => f.id !== imagenId);
    await conexion.query("UPDATE producto_imagenes SET orden = orden + 100 WHERE producto_id = ?", [productoId]);
    for (const [i, f] of restantes.entries()) {
      await conexion.query("UPDATE producto_imagenes SET orden = ? WHERE id = ?", [i + 1, f.id]);
    }
    await conexion.commit();
  } catch (error) {
    await conexion.rollback();
    throw error;
  } finally {
    conexion.release();
  }

  // Si ningún otro producto usa la misma foto, se borra el archivo
  const [[usada]] = await pool.query("SELECT COUNT(*) AS n FROM producto_imagenes WHERE url = ?", [url]);
  if (Number(usada.n) === 0) await Almacenamiento.eliminar(url);
  return url;
}

module.exports = { listar, agregar, ordenar, eliminar, ErrorImagenes };

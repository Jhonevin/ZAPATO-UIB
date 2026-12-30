/* =========================================================
   ZAPATO UIB – Panel: Productos e inventario
   Crear y editar es UNA transacción: producto + tallas (stock)
   + colores + foto principal. Nunca se borra un producto:
   se desactiva (puede estar en pedidos antiguos).
   ========================================================= */
"use strict";

const { pool } = require("../../config/db");
const { paginar, respuestaPaginada, escaparLike } = require("../../utils/paginar");

class ErrorProducto extends Error {
  constructor(estado, mensaje, campo) {
    super(mensaje);
    this.estado = estado;
    this.campo = campo;
  }
}

const INVENTARIO = "CAST(COALESCE((SELECT SUM(t.stock) FROM producto_tallas t WHERE t.producto_id = p.id), 0) AS UNSIGNED)";

// Filtros fijos del panel (el usuario solo elige la clave)
const FILTROS_ESTADO = {
  activos: "p.activo = 1",
  inactivos: "p.activo = 0",
  agotados: `${INVENTARIO} = 0`,
  "stock-bajo": `${INVENTARIO} BETWEEN 1 AND 5`,
};

async function listar({ q, estado, categoria, pagina, limite }) {
  const pag = paginar(pagina, limite);
  const condiciones = [];
  const valores = [];

  if (FILTROS_ESTADO[estado]) condiciones.push(FILTROS_ESTADO[estado]);
  if (categoria) {
    condiciones.push("p.categoria_id = ?");
    valores.push(categoria);
  }
  if (q) {
    condiciones.push("CONCAT_WS(' ', p.nombre, p.referencia) LIKE ?");
    valores.push(`%${escaparLike(q)}%`);
  }
  const where = condiciones.length ? `WHERE ${condiciones.join(" AND ")}` : "";

  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM productos p ${where}`, valores);
  const [filas] = await pool.query(
    `SELECT p.id, p.referencia, p.nombre, p.genero, c.nombre AS categoria,
            p.precio, p.precio_oferta AS precioOferta, p.activo, p.ventas,
            ${INVENTARIO} AS inventario,
            (SELECT i.url FROM producto_imagenes i WHERE i.producto_id = p.id ORDER BY i.orden LIMIT 1) AS imagen
     FROM productos p JOIN categorias c ON c.id = p.categoria_id
     ${where}
     ORDER BY p.id DESC LIMIT ? OFFSET ?`,
    [...valores, pag.limite, pag.desde],
  );

  return respuestaPaginada(
    filas.map((f) => ({ ...f, activo: Boolean(f.activo), inventario: Number(f.inventario) })),
    Number(total),
    pag,
  );
}

async function obtener(id) {
  const [[p]] = await pool.query(
    `SELECT id, referencia, nombre, slug, descripcion, genero, categoria_id AS categoriaId,
            precio, precio_oferta AS precioOferta, es_nuevo AS nuevo, destacado, activo, ventas
     FROM productos WHERE id = ?`,
    [id],
  );
  if (!p) return null;

  const [[tallas], [colores], [imagenes]] = await Promise.all([
    pool.query("SELECT talla, stock FROM producto_tallas WHERE producto_id = ? ORDER BY talla", [id]),
    pool.query("SELECT color, nombre, hex FROM producto_colores WHERE producto_id = ? ORDER BY color", [id]),
    pool.query("SELECT url, orden FROM producto_imagenes WHERE producto_id = ? ORDER BY orden", [id]),
  ]);

  return {
    ...p,
    nuevo: Boolean(p.nuevo),
    destacado: Boolean(p.destacado),
    activo: Boolean(p.activo),
    tallas,
    colores,
    imagen: imagenes[0]?.url || "",
  };
}

// Fotos que ya existen en la tienda (el Paso 21 agrega la subida de fotos nuevas)
async function imagenesDisponibles() {
  const [filas] = await pool.query("SELECT DISTINCT url FROM producto_imagenes ORDER BY url");
  return filas.map((f) => f.url);
}

// "UIB Runner Black" → "uib-runner-black"
function crearSlug(texto) {
  return String(texto)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70);
}

/**
 * Crea (id = null) o edita un producto con todo lo suyo.
 * Devuelve { id, cambios } — cambios es un texto corto para la auditoría.
 */
async function guardar(d, id = null) {
  const conexion = await pool.getConnection();
  try {
    await conexion.beginTransaction();

    const [[categoria]] = await conexion.query("SELECT id FROM categorias WHERE id = ?", [d.categoriaId]);
    if (!categoria) throw new ErrorProducto(400, "La categoría no existe.", "categoriaId");

    let anterior = null;
    if (id) {
      [[anterior]] = await conexion.query("SELECT * FROM productos WHERE id = ? FOR UPDATE", [id]);
      if (!anterior) throw new ErrorProducto(404, "Producto no encontrado.");
    }

    // Slug único: si otro producto ya lo usa se le agrega la referencia
    let slug = crearSlug(d.nombre);
    const [[repetido]] = await conexion.query("SELECT id FROM productos WHERE slug = ? AND id <> ?", [slug, id || 0]);
    if (repetido) slug = crearSlug(`${d.nombre} ${d.referencia}`);

    const columnas = {
      referencia: d.referencia,
      nombre: d.nombre,
      slug,
      descripcion: d.descripcion,
      genero: d.genero,
      categoria_id: d.categoriaId,
      precio: d.precio,
      precio_oferta: d.precioOferta || null,
      es_nuevo: d.nuevo,
      destacado: d.destacado,
      activo: d.activo,
    };

    try {
      if (id) {
        await conexion.query("UPDATE productos SET ? WHERE id = ?", [columnas, id]);
      } else {
        const [r] = await conexion.query("INSERT INTO productos SET ?", [columnas]);
        id = r.insertId;
      }
    } catch (error) {
      if (error.code === "ER_DUP_ENTRY") {
        throw new ErrorProducto(409, "Ya existe un producto con esa referencia.", "referencia");
      }
      throw error;
    }

    // Tallas y stock: se reemplazan por las del formulario
    await conexion.query("DELETE FROM producto_tallas WHERE producto_id = ?", [id]);
    await conexion.query("INSERT INTO producto_tallas (producto_id, talla, stock) VALUES ?", [
      d.tallas.map((t) => [id, t.talla, t.stock]),
    ]);

    await conexion.query("DELETE FROM producto_colores WHERE producto_id = ?", [id]);
    await conexion.query("INSERT INTO producto_colores (producto_id, color, nombre, hex) VALUES ?", [
      d.colores.map((c) => [id, c.color, c.nombre, c.hex]),
    ]);

    // Foto principal (orden 1): se elige al crear; al editar la maneja la galería (Paso 21)
    if (d.imagen) await conexion.query(
      `INSERT INTO producto_imagenes (producto_id, url, texto_alt, orden) VALUES (?, ?, ?, 1)
       ON DUPLICATE KEY UPDATE url = VALUES(url), texto_alt = VALUES(texto_alt)`,
      [id, d.imagen, d.nombre.slice(0, 150)],
    );

    await conexion.commit();

    // Texto corto de lo que cambió (para la auditoría)
    let cambios = `${d.referencia} · ${d.nombre}`;
    if (anterior) {
      const partes = [];
      if (anterior.precio !== d.precio) partes.push(`precio ${anterior.precio} → ${d.precio}`);
      if ((anterior.precio_oferta || null) !== (d.precioOferta || null))
        partes.push(`oferta ${anterior.precio_oferta ?? "—"} → ${d.precioOferta || "—"}`);
      if (Boolean(anterior.activo) !== d.activo) partes.push(d.activo ? "activado" : "desactivado");
      partes.push(`stock total ${d.tallas.reduce((s, t) => s + t.stock, 0)}`);
      cambios += ` · ${partes.join(" · ")}`;
    }
    return { id, cambios };
  } catch (error) {
    await conexion.rollback();
    throw error;
  } finally {
    conexion.release();
  }
}

async function cambiarEstado(id, activo) {
  const [r] = await pool.query("UPDATE productos SET activo = ? WHERE id = ?", [activo, id]);
  if (r.affectedRows === 0) return null;
  const [[p]] = await pool.query("SELECT referencia, nombre FROM productos WHERE id = ?", [id]);
  return p;
}

module.exports = { listar, obtener, guardar, cambiarEstado, imagenesDisponibles, crearSlug, ErrorProducto };

/* =========================================================
   ZAPATO UIB – Modelo de productos (única capa con SQL)
   ⚠ Seguridad: TODO valor que viene del usuario va con "?"
   (consulta parametrizada). Nunca se pega texto en el SQL.
   El ORDER BY sale de una lista fija, no del usuario.
   ========================================================= */
"use strict";

const { pool } = require("../config/db");

// Columnas comunes de la lista y del detalle
const COLUMNAS = `
  p.id, p.referencia, p.nombre, p.slug, p.genero,
  c.slug AS categoria, c.nombre AS categoria_nombre,
  p.precio, p.precio_oferta, p.es_nuevo, p.destacado, p.ventas,
  DATE_FORMAT(p.fecha_publicacion, '%Y-%m-%d') AS fecha_publicacion,
  CAST(COALESCE((SELECT SUM(t.stock) FROM producto_tallas t WHERE t.producto_id = p.id), 0) AS UNSIGNED) AS inventario,
  (SELECT GROUP_CONCAT(t.talla ORDER BY t.talla) FROM producto_tallas t WHERE t.producto_id = p.id) AS tallas,
  (SELECT GROUP_CONCAT(pc.color ORDER BY pc.color) FROM producto_colores pc WHERE pc.producto_id = p.id) AS colores,
  (SELECT i.url FROM producto_imagenes i WHERE i.producto_id = p.id ORDER BY i.orden LIMIT 1) AS imagen`;

const DESDE = `
  FROM productos p
  JOIN categorias c ON c.id = p.categoria_id`;

// Lista fija de órdenes permitidos (el usuario solo elige la clave)
const ORDEN_SQL = {
  recientes: "p.fecha_publicacion DESC, p.id DESC",
  "precio-asc": "COALESCE(p.precio_oferta, p.precio) ASC, p.id ASC",
  "precio-desc": "COALESCE(p.precio_oferta, p.precio) DESC, p.id ASC",
  vendidos: "p.ventas DESC, p.id ASC",
};

// "50%_off" → "50\%\_off": que % y _ se busquen como texto normal
function escaparLike(texto) {
  return texto.replace(/[\\%_]/g, (c) => `\\${c}`);
}

// Arma el WHERE y sus valores a partir de los filtros ya validados
function construirFiltros(f) {
  const condiciones = ["p.activo = 1", "c.activo = 1"]; // Paso 20: categoría desactivada = productos ocultos
  const valores = [];

  if (f.genero?.length) {
    condiciones.push("p.genero IN (?)");
    valores.push(f.genero);
  }
  if (f.categoria?.length) {
    condiciones.push("c.slug IN (?)");
    valores.push(f.categoria);
  }
  if (f.talla?.length) {
    condiciones.push("EXISTS (SELECT 1 FROM producto_tallas t WHERE t.producto_id = p.id AND t.talla IN (?))");
    valores.push(f.talla.map(Number));
  }
  if (f.color?.length) {
    condiciones.push("EXISTS (SELECT 1 FROM producto_colores pc WHERE pc.producto_id = p.id AND pc.color IN (?))");
    valores.push(f.color);
  }
  if (f.oferta) condiciones.push("p.precio_oferta IS NOT NULL");
  if (f.nuevo) condiciones.push("p.es_nuevo = 1");

  // Búsqueda: TODAS las palabras deben aparecer (igual que el frontend).
  // La intercalación utf8mb4_0900_ai_ci ignora tildes y mayúsculas.
  if (f.q) {
    const palabras = f.q.split(/\s+/).filter(Boolean).slice(0, 8);
    for (const palabra of palabras) {
      condiciones.push(`CONCAT_WS(' ', p.nombre, p.referencia, 'ZAPATO UIB', c.nombre, p.genero,
        (SELECT GROUP_CONCAT(pc.nombre SEPARATOR ' ') FROM producto_colores pc WHERE pc.producto_id = p.id)
      ) LIKE ?`);
      valores.push(`%${escaparLike(palabra)}%`);
    }
  }

  return { where: `WHERE ${condiciones.join(" AND ")}`, valores };
}

async function listar(filtros, { orden = "recientes", pagina = 1, limite = 6 } = {}) {
  const { where, valores } = construirFiltros(filtros);

  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total ${DESDE} ${where}`, valores);

  const [filas] = await pool.query(
    `SELECT ${COLUMNAS} ${DESDE} ${where} ORDER BY ${ORDEN_SQL[orden] || ORDEN_SQL.recientes} LIMIT ? OFFSET ?`,
    [...valores, limite, (pagina - 1) * limite],
  );

  return { filas, total: Number(total) };
}

async function buscarPorId(id) {
  const [[producto]] = await pool.query(
    `SELECT ${COLUMNAS}, p.descripcion ${DESDE} WHERE p.id = ? AND p.activo = 1 AND c.activo = 1`,
    [id],
  );
  if (!producto) return null;

  const [[tallas], [colores], [imagenes]] = await Promise.all([
    pool.query("SELECT talla, stock FROM producto_tallas WHERE producto_id = ? ORDER BY talla", [id]),
    pool.query("SELECT color AS clave, nombre, hex FROM producto_colores WHERE producto_id = ? ORDER BY color", [id]),
    pool.query("SELECT url, texto_alt AS alt, orden FROM producto_imagenes WHERE producto_id = ? ORDER BY orden", [id]),
  ]);

  return { ...producto, detalleTallas: tallas, detalleColores: colores, imagenes };
}

module.exports = { listar, buscarPorId };

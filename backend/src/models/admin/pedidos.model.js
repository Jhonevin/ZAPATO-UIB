/* =========================================================
   ZAPATO UIB – Panel: Pedidos
   Cambios de estado permitidos (no se puede saltar ni volver atrás):
     pendiente → pagado | cancelado
     pagado    → enviado | cancelado
     enviado   → entregado
   Al cancelar, las unidades vuelven al inventario (transacción).
   ========================================================= */
"use strict";

const { pool } = require("../../config/db");
const { paginar, respuestaPaginada, escaparLike } = require("../../utils/paginar");
const { registrar } = require("../../utils/auditoria");

const ESTADOS = ["pendiente", "pagado", "enviado", "entregado", "cancelado"];
const SIGUIENTES = {
  pendiente: ["pagado", "cancelado"],
  pagado: ["enviado", "cancelado"],
  enviado: ["entregado"],
  entregado: [],
  cancelado: [],
};

class ErrorEstado extends Error {
  constructor(estado, mensaje) {
    super(mensaje);
    this.estado = estado;
  }
}

async function listar({ q, estado, pagina, limite }) {
  const pag = paginar(pagina, limite);
  const condiciones = [];
  const valores = [];
  if (ESTADOS.includes(estado)) {
    condiciones.push("p.estado = ?");
    valores.push(estado);
  }
  if (q) {
    condiciones.push("CONCAT_WS(' ', p.numero, p.nombre_cliente, p.correo, p.ciudad) LIKE ?");
    valores.push(`%${escaparLike(q)}%`);
  }
  const where = condiciones.length ? `WHERE ${condiciones.join(" AND ")}` : "";

  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM pedidos p ${where}`, valores);
  const [filas] = await pool.query(
    `SELECT p.numero, DATE_FORMAT(p.creado_en, '%Y-%m-%d %H:%i') AS fecha, p.nombre_cliente AS cliente,
            p.correo, p.ciudad, p.metodo_pago AS pago, p.total, p.estado,
            (SELECT COALESCE(SUM(d.cantidad), 0) FROM pedido_detalle d WHERE d.pedido_id = p.id) AS unidades
     FROM pedidos p ${where} ORDER BY p.id DESC LIMIT ? OFFSET ?`,
    [...valores, pag.limite, pag.desde],
  );
  // Cuántos pedidos hay en cada estado (para los filtros del panel)
  const [conteo] = await pool.query("SELECT estado, COUNT(*) AS total FROM pedidos GROUP BY estado");

  return {
    ...respuestaPaginada(filas.map((f) => ({ ...f, unidades: Number(f.unidades) })), Number(total), pag),
    porEstado: Object.fromEntries(conteo.map((c) => [c.estado, Number(c.total)])),
  };
}

async function cambiarEstado(req, numero, nuevo) {
  const conexion = await pool.getConnection();
  try {
    await conexion.beginTransaction();

    const [[pedido]] = await conexion.query("SELECT id, estado FROM pedidos WHERE numero = ? FOR UPDATE", [numero]);
    if (!pedido) throw new ErrorEstado(404, "Pedido no encontrado.");
    if (!SIGUIENTES[pedido.estado].includes(nuevo)) {
      throw new ErrorEstado(409, `Un pedido "${pedido.estado}" no puede pasar a "${nuevo}".`);
    }

    await conexion.query("UPDATE pedidos SET estado = ? WHERE id = ?", [nuevo, pedido.id]);

    let detalle = `${pedido.estado} → ${nuevo}`;
    if (nuevo === "cancelado") {
      // Las unidades vuelven a su talla y se restan de "más vendidos"
      const [lineas] = await conexion.query(
        "SELECT producto_id, talla, cantidad FROM pedido_detalle WHERE pedido_id = ?",
        [pedido.id],
      );
      for (const l of lineas) {
        await conexion.query(
          `INSERT INTO producto_tallas (producto_id, talla, stock) VALUES (?, ?, ?)
           ON DUPLICATE KEY UPDATE stock = stock + VALUES(stock)`,
          [l.producto_id, l.talla, l.cantidad],
        );
        await conexion.query("UPDATE productos SET ventas = GREATEST(ventas - ?, 0) WHERE id = ?", [l.cantidad, l.producto_id]);
      }
      detalle += ` · ${lineas.reduce((s, l) => s + l.cantidad, 0)} unidades devueltas al inventario`;
    }

    await registrar(req, "estado", "pedido", numero, detalle, conexion);
    await conexion.commit();
    return { numero, estado: nuevo, siguientes: SIGUIENTES[nuevo] };
  } catch (error) {
    await conexion.rollback();
    throw error;
  } finally {
    conexion.release();
  }
}

module.exports = { listar, cambiarEstado, ESTADOS, SIGUIENTES, ErrorEstado };

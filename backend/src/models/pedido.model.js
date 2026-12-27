/* =========================================================
   ZAPATO UIB – Modelo de pedidos (Paso 18)
   Crear un pedido es UNA transacción: o se hace todo, o nada.
     1. Lee el carrito del usuario (precios actuales de MySQL)
     2. Descuenta el stock de cada talla (si no alcanza → se cancela todo)
     3. Guarda el pedido y su detalle (copia de nombre y precio)
     4. Suma las ventas de cada producto y vacía el carrito
   ========================================================= */
"use strict";

const { pool } = require("../config/db");
const { ENVIOS } = require("../config/tienda");
const CarritoModelo = require("./carrito.model");

class ErrorPedido extends Error {
  constructor(estado, mensaje) {
    super(mensaje);
    this.estado = estado;
  }
}

// Totales calculados SIEMPRE en el servidor (nunca se confía en el navegador)
function calcularTotales(lineas, tipoEnvio) {
  const subtotalNormal = lineas.reduce((s, l) => s + l.precio * l.cantidad, 0);
  const subtotal = lineas.reduce((s, l) => s + (l.precio_oferta ?? l.precio) * l.cantidad, 0);
  const descuentos = subtotalNormal - subtotal;
  const regla = ENVIOS[tipoEnvio] || ENVIOS.estandar;
  const gratis = regla.gratisDesde !== null && subtotal >= regla.gratisDesde;
  const envio = gratis ? 0 : regla.precio;
  return { subtotalNormal, descuentos, subtotal, envio, total: subtotal + envio };
}

// "UIB-20261227-0007": fecha de hoy + id del pedido
function numeroPedido(id) {
  const hoy = new Date();
  const fecha = `${hoy.getFullYear()}${String(hoy.getMonth() + 1).padStart(2, "0")}${String(hoy.getDate()).padStart(2, "0")}`;
  return `UIB-${fecha}-${String(id).padStart(4, "0")}`;
}

async function crear(usuarioId, d) {
  const conexion = await pool.getConnection();
  try {
    await conexion.beginTransaction();

    const lineas = await CarritoModelo.listar(usuarioId, conexion);
    if (lineas.length === 0) throw new ErrorPedido(400, "Tu carrito está vacío.");

    // 2. Stock: el UPDATE solo funciona si alcanza (stock >= cantidad)
    for (const l of lineas) {
      const [r] = await conexion.query(
        "UPDATE producto_tallas SET stock = stock - ? WHERE producto_id = ? AND talla = ? AND stock >= ?",
        [l.cantidad, l.producto_id, l.talla, l.cantidad],
      );
      if (r.affectedRows !== 1) {
        throw new ErrorPedido(
          409,
          `No hay suficientes unidades de ${l.nombre} en talla ${l.talla} (quedan ${l.stock_talla}). Ajusta tu carrito.`,
        );
      }
    }

    // 3. Pedido + detalle
    const t = calcularTotales(lineas, d.envio);
    const estado = d.pago === "demo" ? "pagado" : "pendiente"; // Pago de demostración: aprobado al instante
    const temporal = `TMP-${Date.now()}`.slice(0, 20);

    const [resultado] = await conexion.query(
      `INSERT INTO pedidos (numero, usuario_id, nombre_cliente, correo, telefono, direccion, ciudad,
         departamento, barrio, indicaciones, envio, metodo_pago, subtotal, descuento, costo_envio, total, estado)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        temporal, usuarioId, `${d.nombre} ${d.apellido}`, d.correo, d.celular, d.direccion, d.ciudad,
        d.departamento, d.barrio || null, d.indicaciones || null, d.envio, d.pago,
        t.subtotalNormal, t.descuentos, t.envio, t.subtotalNormal - t.descuentos + t.envio, estado,
      ],
    );
    const numero = numeroPedido(resultado.insertId);
    await conexion.query("UPDATE pedidos SET numero = ? WHERE id = ?", [numero, resultado.insertId]);

    await conexion.query(
      `INSERT INTO pedido_detalle (pedido_id, producto_id, nombre_producto, talla, color, cantidad, precio_unitario)
       VALUES ?`,
      [lineas.map((l) => [resultado.insertId, l.producto_id, l.nombre, l.talla, l.color, l.cantidad, l.precio_oferta ?? l.precio])],
    );

    // 4. Ventas ("Más vendidos") y carrito vacío
    for (const l of lineas) {
      await conexion.query("UPDATE productos SET ventas = ventas + ? WHERE id = ?", [l.cantidad, l.producto_id]);
    }
    await CarritoModelo.vaciar(usuarioId, conexion);

    await conexion.commit();
    return { numero, estado, total: t.total };
  } catch (error) {
    await conexion.rollback();
    throw error;
  } finally {
    conexion.release();
  }
}

// Pedidos del usuario (más recientes primero)
async function listarDeUsuario(usuarioId) {
  const [filas] = await pool.query(
    `SELECT p.numero, DATE_FORMAT(p.creado_en, '%Y-%m-%d %H:%i') AS fecha, p.estado, p.total,
            (SELECT COALESCE(SUM(d.cantidad), 0) FROM pedido_detalle d WHERE d.pedido_id = p.id) AS unidades
     FROM pedidos p WHERE p.usuario_id = ? ORDER BY p.id DESC`,
    [usuarioId],
  );
  return filas.map((f) => ({ ...f, unidades: Number(f.unidades) }));
}

// Un pedido completo. Si no es admin, solo puede ver los suyos.
async function buscarPorNumero(numero, usuario) {
  const [[p]] = await pool.query(
    `SELECT p.*, DATE_FORMAT(p.creado_en, '%Y-%m-%d %H:%i') AS fecha
     FROM pedidos p WHERE p.numero = ? AND (p.usuario_id = ? OR ? = 'admin')`,
    [numero, usuario.id, usuario.rol],
  );
  if (!p) return null;

  const [detalle] = await pool.query(
    `SELECT d.producto_id, d.nombre_producto, d.talla, d.color, d.cantidad, d.precio_unitario, pr.referencia,
            (SELECT i.url FROM producto_imagenes i WHERE i.producto_id = d.producto_id ORDER BY i.orden LIMIT 1) AS imagen
     FROM pedido_detalle d JOIN productos pr ON pr.id = d.producto_id
     WHERE d.pedido_id = ? ORDER BY d.id`,
    [p.id],
  );

  return {
    numero: p.numero,
    fecha: p.fecha,
    estado: p.estado,
    cliente: { nombre: p.nombre_cliente, correo: p.correo, celular: p.telefono },
    direccion: { direccion: p.direccion, barrio: p.barrio, ciudad: p.ciudad, departamento: p.departamento, indicaciones: p.indicaciones },
    envio: p.envio,
    pago: p.metodo_pago,
    productos: detalle.map((d) => ({
      id: d.producto_id,
      nombre: d.nombre_producto,
      referencia: d.referencia,
      imagen: d.imagen,
      talla: d.talla,
      color: d.color,
      cantidad: d.cantidad,
      unitario: d.precio_unitario,
      subtotal: d.precio_unitario * d.cantidad,
    })),
    totales: { subtotalNormal: p.subtotal, descuentos: p.descuento, envio: p.costo_envio, total: p.total },
  };
}

module.exports = { crear, listarDeUsuario, buscarPorNumero, ErrorPedido };

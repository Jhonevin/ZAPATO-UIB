/* =========================================================
   ZAPATO UIB – Reglas de la tienda (las usa el servidor para
   calcular el total REAL del pedido; el navegador solo muestra).
   ⚠ Si cambias un valor aquí, cámbialo también en frontend/js/carrito.js
   ========================================================= */
"use strict";

const ENVIOS = {
  estandar: { nombre: "Estándar", dias: "3 a 5 días hábiles", precio: 12000, gratisDesde: 300000 },
  express: { nombre: "Express", dias: "1 a 2 días hábiles", precio: 25000, gratisDesde: null },
};

const CANTIDAD_MAXIMA_LINEA = 10;

const METODOS_PAGO = ["demo", "transferencia", "contraentrega"];

module.exports = { ENVIOS, CANTIDAD_MAXIMA_LINEA, METODOS_PAGO };

/* =========================================================
   ZAPATO UIB – Validación del checkout (mismas reglas que js/checkout.js)
   ⚠ Pago SIMULADO: nunca se reciben datos de tarjetas.
   ========================================================= */
"use strict";

const { body, param } = require("express-validator");
const { ENVIOS, METODOS_PAGO } = require("../config/tienda");

const texto = (campo, min, max, mensaje) =>
  body(campo).isString().withMessage(mensaje).trim().isLength({ min, max }).withMessage(mensaje);

const reglasCrear = [
  texto("nombre", 2, 30, "Escribe tu nombre (2 a 30 letras).").matches(/^[\p{L} .'-]+$/u).withMessage("El nombre solo puede tener letras."),
  texto("apellido", 2, 30, "Escribe tu apellido (2 a 30 letras).").matches(/^[\p{L} .'-]+$/u).withMessage("El apellido solo puede tener letras."),
  body("correo").isString().withMessage("Escribe un correo válido.").trim().toLowerCase().isEmail().withMessage("Escribe un correo válido.").isLength({ max: 120 }).withMessage("El correo es demasiado largo."),
  body("celular").isString().trim().matches(/^3\d{9}$/).withMessage("Escribe un celular de 10 dígitos que empiece por 3."),
  texto("departamento", 3, 40, "Selecciona el departamento."),
  texto("ciudad", 2, 60, "Escribe la ciudad o municipio."),
  texto("direccion", 5, 150, "Escribe la dirección completa (mínimo 5 caracteres)."),
  body("barrio").optional({ values: "falsy" }).isString().trim().isLength({ max: 60 }).withMessage("El barrio es demasiado largo."),
  body("indicaciones").optional({ values: "falsy" }).isString().trim().isLength({ max: 200 }).withMessage("Las indicaciones son demasiado largas (máx. 200)."),
  body("envio").isIn(Object.keys(ENVIOS)).withMessage("Elige un tipo de envío."),
  body("pago").isIn(METODOS_PAGO).withMessage("Elige un método de pago."),
];

const reglasNumero = [
  param("numero").matches(/^UIB-\d{8}-\d{4,}$/).withMessage("Número de pedido inválido."),
];

module.exports = { reglasCrear, reglasNumero };

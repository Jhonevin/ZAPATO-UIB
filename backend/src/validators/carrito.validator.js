/* =========================================================
   ZAPATO UIB – Validación del carrito
   ========================================================= */
"use strict";

const { body, param } = require("express-validator");

const productoId = (campo) => body(campo).isInt({ min: 1 }).withMessage("Producto inválido.").toInt();
const talla = (campo) => body(campo).isInt({ min: 30, max: 50 }).withMessage("Talla inválida.").toInt();
const color = (campo) =>
  body(campo).isString().trim().toLowerCase().matches(/^[a-z]{2,20}$/).withMessage("Color inválido.");
const cantidad = (campo) => body(campo).isInt({ min: 1, max: 10 }).withMessage("La cantidad debe estar entre 1 y 10.").toInt();

const reglasAgregar = [productoId("productoId"), talla("talla"), color("color"), cantidad("cantidad")];

const reglasLinea = [param("id").isInt({ min: 1 }).withMessage("Línea inválida.").toInt()];

// PATCH: se cambia la cantidad O la talla
const reglasCambiar = [
  ...reglasLinea,
  body().custom((datos) => datos && (datos.cantidad !== undefined) !== (datos.talla !== undefined))
    .withMessage("Envía cantidad o talla (solo una)."),
  body("cantidad").optional().isInt({ min: 1, max: 10 }).withMessage("La cantidad debe estar entre 1 y 10.").toInt(),
  body("talla").optional().isInt({ min: 30, max: 50 }).withMessage("Talla inválida.").toInt(),
];

// Carrito del navegador que se une al iniciar sesión (máximo 30 líneas)
const reglasFusionar = [
  body("items").isArray({ max: 30 }).withMessage("items debe ser una lista (máximo 30)."),
  productoId("items.*.productoId"),
  talla("items.*.talla"),
  color("items.*.color"),
  cantidad("items.*.cantidad"),
];

module.exports = { reglasAgregar, reglasLinea, reglasCambiar, reglasFusionar };

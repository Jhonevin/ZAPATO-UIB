/* =========================================================
   ZAPATO UIB – Reglas de validación del formulario de contacto
   Son las MISMAS reglas que valida el navegador (js/main.js),
   pero en el servidor: nunca se confía solo en el frontend.
   ========================================================= */
"use strict";

const { body } = require("express-validator");

const ASUNTOS = ["pedido", "cambio", "producto", "otro"];

const reglasContacto = [
  body("nombre")
    .trim()
    .notEmpty().withMessage("El nombre es obligatorio.")
    .isLength({ min: 3, max: 60 }).withMessage("El nombre debe tener entre 3 y 60 caracteres."),
  body("correo")
    .trim()
    .notEmpty().withMessage("El correo es obligatorio.")
    .isEmail().withMessage("El correo no es válido.")
    .isLength({ max: 120 }).withMessage("El correo es demasiado largo.")
    .normalizeEmail(),
  body("asunto")
    .trim()
    .isIn(ASUNTOS).withMessage(`El asunto debe ser uno de: ${ASUNTOS.join(", ")}.`),
  body("mensaje")
    .trim()
    .isLength({ min: 10, max: 1000 }).withMessage("El mensaje debe tener entre 10 y 1000 caracteres."),
];

module.exports = { reglasContacto };

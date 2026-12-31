/* =========================================================
   ZAPATO UIB – Validación de registro e inicio de sesión
   Mismas reglas que valida el navegador (js/auth.js).
   ========================================================= */
"use strict";

const { body } = require("express-validator");

// El correo se guarda siempre en minúsculas y sin espacios
const correo = () =>
  body("correo")
    .isString().withMessage("El correo es obligatorio.")
    .trim()
    .toLowerCase()
    .notEmpty().withMessage("El correo es obligatorio.")
    .isEmail().withMessage("Escribe un correo válido.")
    .isLength({ max: 120 }).withMessage("El correo es demasiado largo.");

const reglasRegistro = [
  body("nombre")
    .isString().withMessage("El nombre es obligatorio.")
    .trim()
    .isLength({ min: 3, max: 60 }).withMessage("El nombre debe tener entre 3 y 60 caracteres.")
    .matches(/^[\p{L} .'-]+$/u).withMessage("El nombre solo puede tener letras y espacios."),
  correo(),
  body("contrasena")
    .isString().withMessage("La contraseña es obligatoria.")
    // bcrypt solo usa los primeros 72 bytes: más largo no da más seguridad
    .isLength({ min: 8, max: 72 }).withMessage("La contraseña debe tener entre 8 y 72 caracteres.")
    .matches(/\p{L}/u).withMessage("La contraseña debe tener al menos una letra.")
    .matches(/\d/).withMessage("La contraseña debe tener al menos un número."),
];

// Misma regla de contraseña nueva que en el registro
const contrasenaNueva = (campo) =>
  body(campo)
    .isString().withMessage("La contraseña es obligatoria.")
    .isLength({ min: 8, max: 72 }).withMessage("La contraseña debe tener entre 8 y 72 caracteres.")
    .matches(/\p{L}/u).withMessage("La contraseña debe tener al menos una letra.")
    .matches(/\d/).withMessage("La contraseña debe tener al menos un número.");

// Paso 23: cambiar la contraseña desde "Mi cuenta"
const reglasCambiarContrasena = [
  body("actual").isString().isLength({ min: 1, max: 72 }).withMessage("Escribe tu contraseña actual."),
  contrasenaNueva("nueva").custom((nueva, { req }) => nueva !== req.body.actual)
    .withMessage("La nueva contraseña debe ser distinta de la actual."),
];

const reglasLogin = [
  correo(),
  body("contrasena")
    .isString().withMessage("La contraseña es obligatoria.")
    .isLength({ min: 1, max: 72 }).withMessage("Escribe tu contraseña."),
];

module.exports = { reglasRegistro, reglasLogin, reglasCambiarContrasena };

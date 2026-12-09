/* =========================================================
   ZAPATO UIB – Revisa el resultado de las reglas de validación
   Si algo falla, responde 400 con la lista de errores por campo.
   ========================================================= */
"use strict";

const { validationResult } = require("express-validator");

function validar(req, res, next) {
  const resultado = validationResult(req);
  if (resultado.isEmpty()) return next();

  return res.status(400).json({
    ok: false,
    mensaje: "Revisa los datos enviados.",
    errores: resultado.array({ onlyFirstError: true }).map((e) => ({ campo: e.path, mensaje: e.msg })),
  });
}

module.exports = validar;

/* ZAPATO UIB – Ninguna ruta coincidió: 404 en JSON */
"use strict";

function noEncontrado(req, res) {
  res.status(404).json({
    ok: false,
    mensaje: `La ruta ${req.method} ${req.originalUrl} no existe.`,
  });
}

module.exports = noEncontrado;

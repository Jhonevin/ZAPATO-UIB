/* =========================================================
   ZAPATO UIB – Recepción de fotos (multer) · Paso 21
   Las fotos llegan a la memoria (no al disco) con límites estrictos;
   services/almacenamiento.js las revisa, convierte y guarda.
   ========================================================= */
"use strict";

const multer = require("multer");
const config = require("../config/env");

const TIPOS = ["image/jpeg", "image/png", "image/webp"];
const { tamanoMaximoMB, maximoPorProducto } = config.imagenes;

const recibir = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: tamanoMaximoMB * 1024 * 1024, files: maximoPorProducto, fields: 0, parts: maximoPorProducto },
  fileFilter(req, archivo, listo) {
    if (TIPOS.includes(archivo.mimetype)) return listo(null, true);
    const error = new multer.MulterError("LIMIT_UNEXPECTED_FILE", archivo.fieldname);
    error.message = `"${archivo.originalname}": solo se aceptan fotos JPG, PNG o WebP.`;
    return listo(error);
  },
}).array("imagenes", maximoPorProducto);

const MENSAJES = {
  LIMIT_FILE_SIZE: `Cada foto puede pesar máximo ${tamanoMaximoMB} MB.`,
  LIMIT_FILE_COUNT: `Puedes subir máximo ${maximoPorProducto} fotos a la vez.`,
  LIMIT_PART_COUNT: `Puedes subir máximo ${maximoPorProducto} fotos a la vez.`,
  LIMIT_FIELD_COUNT: "Solo se aceptan fotos en este formulario.",
};

// Convierte los errores de multer en respuestas 400 claras
function subirImagenes(req, res, next) {
  recibir(req, res, (error) => {
    if (!error) return next();
    if (error instanceof multer.MulterError) {
      return res.status(400).json({ ok: false, mensaje: MENSAJES[error.code] || error.message || "No se pudo recibir la foto." });
    }
    return next(error);
  });
}

module.exports = { subirImagenes };

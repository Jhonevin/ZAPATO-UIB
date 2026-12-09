/* =========================================================
   ZAPATO UIB – Error con código HTTP
   Uso en un controlador:  throw new ErrorApp("Producto no encontrado", 404);
   manejoErrores.js lo convierte en una respuesta JSON.
   ========================================================= */
"use strict";

class ErrorApp extends Error {
  constructor(mensaje, estado = 500) {
    super(mensaje);
    this.name = "ErrorApp";
    this.estado = estado;
  }
}

module.exports = ErrorApp;

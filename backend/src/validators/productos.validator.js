/* =========================================================
   ZAPATO UIB – Validación de filtros y parámetros de productos
   Todo lo que llega por la URL se revisa aquí ANTES de tocar
   la base de datos. Un valor inválido → 400 con el error.
   ========================================================= */
"use strict";

const { query, param } = require("express-validator");
const { aLista } = require("../utils/listas");

const GENEROS = ["hombre", "mujer"];
const CATEGORIAS = ["deportivos", "casual", "formales"];
// Mismos valores del <select id="ordenar"> del frontend
const ORDENES = ["recientes", "precio-asc", "precio-desc", "vendidos"];
const LIMITE_MAXIMO = 24;

// Filtro de varios valores: ?genero=hombre,mujer
function filtroLista(campo, esValido, mensaje, maximo = 10) {
  return query(campo)
    .optional()
    .customSanitizer(aLista)
    .custom((lista) => lista.length > 0 && lista.length <= maximo && lista.every(esValido))
    .withMessage(mensaje);
}

// Filtro de sí/no: ?oferta=1
function filtroBooleano(campo) {
  return query(campo)
    .optional()
    .isIn(["0", "1", "true", "false"]).withMessage(`${campo} debe ser 1 o 0.`)
    .toBoolean(true);
}

const reglasListado = [
  filtroLista("genero", (v) => GENEROS.includes(v), `genero debe ser: ${GENEROS.join(", ")}.`),
  filtroLista("categoria", (v) => CATEGORIAS.includes(v), `categoria debe ser: ${CATEGORIAS.join(", ")}.`),
  filtroLista("talla", (v) => /^\d{2}$/.test(v) && v >= 30 && v <= 50, "talla debe ser un número entre 30 y 50.", 21),
  filtroLista("color", (v) => /^[a-z]{2,20}$/.test(v), "color solo admite letras sin tildes (ej: negro, marron)."),
  filtroBooleano("oferta"),
  filtroBooleano("nuevo"),
  query("q")
    .optional()
    .isString().withMessage("q debe ser texto.")
    .trim()
    .isLength({ max: 60 }).withMessage("La búsqueda admite máximo 60 caracteres."),
  query("orden")
    .optional()
    .isIn(ORDENES).withMessage(`orden debe ser: ${ORDENES.join(", ")}.`),
  query("pagina")
    .optional()
    .isInt({ min: 1, max: 1000 }).withMessage("pagina debe ser un número entero desde 1.")
    .toInt(),
  query("limite")
    .optional()
    .isInt({ min: 1, max: LIMITE_MAXIMO }).withMessage(`limite debe estar entre 1 y ${LIMITE_MAXIMO}.`)
    .toInt(),
];

const reglasId = [
  param("id")
    .isInt({ min: 1, max: 4294967295 }).withMessage("El id debe ser un número entero positivo.")
    .toInt(),
];

module.exports = { reglasListado, reglasId, ORDENES };

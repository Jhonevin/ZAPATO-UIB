/* =========================================================
   ZAPATO UIB – Utilidades para filtros con varios valores
   Acepta ?color=negro,blanco  o  ?color=negro&color=blanco
   y siempre devuelve un arreglo limpio: ["negro", "blanco"]
   ========================================================= */
"use strict";

function aLista(valor) {
  if (valor === undefined || valor === null) return [];
  return [...new Set(
    [].concat(valor)
      .flatMap((v) => String(v).split(","))
      .map((v) => v.trim().toLowerCase())
      .filter(Boolean),
  )];
}

module.exports = { aLista };

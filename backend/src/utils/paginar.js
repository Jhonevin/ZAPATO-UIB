/* =========================================================
   ZAPATO UIB – Paginación común de las tablas del panel
   ========================================================= */
"use strict";

function paginar(pagina = 1, limite = 10) {
  const p = Math.max(1, Number(pagina) || 1);
  const l = Math.min(50, Math.max(1, Number(limite) || 10));
  return { pagina: p, limite: l, desde: (p - 1) * l };
}

function respuestaPaginada(filas, total, { pagina, limite }) {
  return { items: filas, total, pagina, limite, paginas: Math.max(1, Math.ceil(total / limite)) };
}

// "50%_off" → "50\%\_off": % y _ se buscan como texto normal en LIKE
function escaparLike(texto) {
  return String(texto).replace(/[\\%_]/g, (c) => `\\${c}`);
}

module.exports = { paginar, respuestaPaginada, escaparLike };

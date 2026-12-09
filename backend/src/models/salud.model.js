/* =========================================================
   ZAPATO UIB – Modelo de salud
   Los modelos son la ÚNICA capa que habla con MySQL.
   Controladores → modelos → base de datos.
   ========================================================= */
"use strict";

const { verificarConexion } = require("../config/db");

async function estadoBaseDeDatos() {
  return verificarConexion();
}

module.exports = { estadoBaseDeDatos };

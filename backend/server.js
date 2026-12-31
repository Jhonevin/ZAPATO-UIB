/* =========================================================
   ZAPATO UIB – Punto de arranque del servidor
   1. Carga las variables de entorno (.env)
   2. Verifica la conexión con MySQL
   3. Arranca Express en el puerto configurado
   ========================================================= */
"use strict";

// Debe ir PRIMERO: así todos los archivos ya ven process.env
require("dotenv").config({ quiet: true });

const app = require("./src/app");
const config = require("./src/config/env");
const { verificarConexion, cerrarConexion } = require("./src/config/db");

async function iniciar() {
  // Si MySQL no responde, el servidor arranca igual y /api/salud lo informa
  const db = await verificarConexion();
  if (db.conectada) {
    console.log(`✔ MySQL conectado (versión ${db.version})`);
  } else {
    console.warn(`⚠ MySQL NO conectado: ${db.motivo}`);
  }

  const servidor = app.listen(config.puerto, () => {
    console.log(`✔ Servidor ZAPATO UIB en http://localhost:${config.puerto} (${config.entorno})`);
    if (config.esProduccion) {
      console.log(`  Fotos subidas: ${config.imagenes.almacenamiento === "bd" ? "base de datos" : "carpeta del disco"}`);
    }
    // Paso 25: avisos de la revisión de producción (no detienen el servidor)
    config.revision.avisos.forEach((aviso) => console.warn(`⚠ ${aviso}`));
  });

  // Cierre ordenado con Ctrl + C: deja de recibir peticiones y libera MySQL
  const apagar = async (senal) => {
    console.log(`\n${senal} recibido: cerrando el servidor...`);
    servidor.close(async () => {
      await cerrarConexion();
      process.exit(0);
    });
  };
  process.on("SIGINT", apagar);
  process.on("SIGTERM", apagar);
}

iniciar();

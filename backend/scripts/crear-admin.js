/* =========================================================
   ZAPATO UIB – Dar o quitar el rol de administrador
   Uso (dentro de la carpeta backend):
     node scripts/crear-admin.js correo@ejemplo.com           → lo vuelve admin
     node scripts/crear-admin.js correo@ejemplo.com --quitar  → vuelve a cliente
     Agrega --produccion para hacerlo en la base publicada (Paso 25).
   La cuenta debe existir (créala antes en pages/registro.html).
   ========================================================= */
"use strict";

require("./lib/entorno"); // .env o .env.produccion (--produccion)
const { pool, cerrarConexion } = require("../src/config/db");

async function principal() {
  const correo = (process.argv[2] || "").trim().toLowerCase();
  const quitar = process.argv.includes("--quitar");
  const rol = quitar ? "cliente" : "admin";

  if (!correo || !correo.includes("@")) {
    console.error("✘ Escribe el correo de la cuenta. Ejemplo:");
    console.error("  node scripts/crear-admin.js jhon.palacios@example.com");
    process.exitCode = 1;
    return;
  }

  const [[usuario]] = await pool.query("SELECT id, nombre, rol FROM usuarios WHERE correo = ?", [correo]);
  if (!usuario) {
    console.error(`✘ No existe una cuenta con el correo ${correo}. Regístrala primero.`);
    process.exitCode = 1;
    return;
  }

  if (usuario.rol === rol) {
    console.log(`✔ ${usuario.nombre} ya tenía el rol "${rol}". No se cambió nada.`);
    return;
  }

  await pool.query("UPDATE usuarios SET rol = ? WHERE id = ?", [rol, usuario.id]);
  console.log(`✔ ${usuario.nombre} (${correo}) ahora tiene el rol "${rol}".`);
  console.log("  El cambio aplica de inmediato: recarga la página de la tienda.");
}

principal()
  .catch((error) => {
    console.error("✘ No se pudo cambiar el rol:", error.message);
    process.exitCode = 1;
  })
  .finally(() => cerrarConexion());

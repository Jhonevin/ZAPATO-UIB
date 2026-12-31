/* =========================================================
   ZAPATO UIB – Revisar la configuración antes de publicar (Paso 25)
   Uso (dentro de la carpeta backend):
     npm run verificar                    (backend/.env)
     npm run verificar -- --produccion    (backend/.env.produccion)
   Revisa variables, conexión cifrada con MySQL y tablas necesarias.
   ⚠ Nunca muestra contraseñas ni secretos: solo si están bien o no.
   ========================================================= */
"use strict";

const entorno = require("./lib/entorno");
process.env.UIB_SOLO_REVISAR = "1"; // env.js informa los errores sin cerrar el programa
const config = require("../src/config/env");
const { pool, cerrarConexion } = require("../src/config/db");

const ok = (t) => console.log(`  ✔ ${t}`);
const mal = (t) => console.log(`  ✘ ${t}`);
const ojo = (t) => console.log(`  ⚠ ${t}`);
let fallos = 0;

const TABLAS = [
  "usuarios", "categorias", "productos", "producto_tallas", "producto_colores", "producto_imagenes",
  "pedidos", "pedido_detalle", "carrito_items", "mensajes_contacto", "auditoria", "archivos_imagen",
];

async function principal() {
  console.log(`\nZAPATO UIB · revisión de ${entorno.archivo} (${config.entorno})\n`);

  console.log("Variables");
  ok(`Entorno: ${config.entorno}${config.esProduccion ? "" : "  (para publicar debe ser production)"}`);
  ok(`Puerto: ${config.puerto}`);
  ok(`MySQL: ${config.db.esLocal ? "en este computador" : "servidor externo"} · base "${config.db.nombre || "(sin nombre)"}"`);
  if (config.db.ssl || config.db.sslCa) ok("Conexión con MySQL cifrada (TLS)");
  else if (config.esProduccion && !config.db.esLocal) (fallos++, mal("Conexión con MySQL SIN cifrar: pon DB_SSL=true"));
  else ojo("Conexión con MySQL sin TLS (aceptable solo en tu computador)");
  ok(`JWT_SECRETO: definido (${process.env.JWT_SECRETO.length} caracteres)`);
  ok(`Orígenes permitidos: ${config.origenesPermitidos.join(", ")}`);
  ok(`Fotos subidas: ${config.imagenes.almacenamiento === "bd" ? "base de datos" : "carpeta del disco"}`);
  if (config.proxyFirma) ok(`Firma del proxy de Netlify: definida (${config.proxyFirma.length} caracteres)`);
  else (config.esProduccion ? ojo : ok)("Firma del proxy de Netlify: no definida" + (config.esProduccion ? "" : " (normal en tu computador)"));

  config.revision.errores.forEach((e) => (fallos++, mal(e)));
  config.revision.avisos.forEach((a) => ojo(a));

  console.log("\nBase de datos");
  try {
    const [[{ version }]] = await pool.query("SELECT VERSION() AS version");
    ok(`Conectada: ${version}`);
    const [[tls]] = await pool.query("SHOW SESSION STATUS LIKE 'Ssl_cipher'").catch(() => [[null]]);
    if (tls?.Value) ok(`Cifrado activo: ${tls.Value}`);
    const [filas] = await pool.query("SHOW TABLES");
    const existentes = new Set(filas.map((f) => Object.values(f)[0]));
    const faltan = TABLAS.filter((t) => !existentes.has(t));
    if (faltan.length) (fallos++, mal(`Faltan tablas: ${faltan.join(", ")}`));
    else ok(`Las ${TABLAS.length} tablas existen`);
    if (existentes.has("usuarios")) {
      const [col] = await pool.query("SHOW COLUMNS FROM usuarios LIKE 'sesion_version'");
      col.length ? ok("Columna usuarios.sesion_version (Paso 23)") : (fallos++, mal("Falta usuarios.sesion_version: ejecuta database/paso23.sql"));
      const [[{ admins }]] = await pool.query("SELECT COUNT(*) AS admins FROM usuarios WHERE rol = 'admin' AND activo = 1");
      admins > 0 ? ok(`Administradores activos: ${admins}`) : ojo("No hay administradores: registra tu cuenta y usa scripts/crear-admin.js");
    }
    if (existentes.has("productos")) {
      const [[{ n }]] = await pool.query("SELECT COUNT(*) AS n FROM productos WHERE activo = 1");
      n > 0 ? ok(`Productos visibles en la tienda: ${n}`) : ojo("No hay productos visibles en la tienda");
    }
  } catch (error) {
    fallos++;
    mal(`No se pudo conectar: ${error.code || error.message}`);
  }

  console.log(fallos ? `\n✘ ${fallos} problema(s) por corregir.\n` : "\n✔ Todo listo.\n");
  process.exitCode = fallos ? 1 : 0;
}

principal().finally(() => cerrarConexion().catch(() => {}));

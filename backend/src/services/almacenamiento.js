/* =========================================================
   ZAPATO UIB – Almacenamiento de fotos de productos (Pasos 21 y 25)
   1. Revisa el CONTENIDO real del archivo con sharp (no confía en
      la extensión ni en el tipo que dice el navegador).
   2. Lo convierte a WebP: foto de 1200 px + miniatura de 400 px.
   3. Lo guarda con un nombre aleatorio (nunca el nombre del usuario).
   Dónde se guarda (ALMACENAMIENTO_IMAGENES en .env):
   - disco (desarrollo): frontend/assets/productos/subidas/<id>/<aleatorio>.webp
       URL guardada: assets/productos/subidas/<id>/<aleatorio>.webp
   - bd (producción):    tabla archivos_imagen de MySQL
       URL guardada: api/imagenes/<aleatorio>.webp  (la entrega la API)
   ========================================================= */
"use strict";

const fs = require("node:fs/promises");
const path = require("node:path");
const crypto = require("node:crypto");
const sharp = require("sharp");
const config = require("../config/env");
const { pool } = require("../config/db");

const FORMATOS = ["jpeg", "png", "webp"];
const URL_DISCO = "assets/productos/subidas"; // Relativa a frontend/
const URL_BD = "api/imagenes"; // Relativa a la raíz del sitio (la API)
const LADO_MINIMO = 300;
const NOMBRE_ARCHIVO = /^[a-f0-9]{24}(-400)?$/;

class ErrorImagen extends Error {
  constructor(mensaje) {
    super(mensaje);
    this.estado = 400;
  }
}

// Revisa la foto y crea las dos versiones WebP en memoria
async function procesar(buffer, nombreOriginal) {
  let info;
  try {
    info = await sharp(buffer).metadata();
  } catch {
    throw new ErrorImagen(`"${nombreOriginal}" no es una imagen válida.`);
  }
  if (!FORMATOS.includes(info.format)) {
    throw new ErrorImagen(`"${nombreOriginal}": solo se aceptan fotos JPG, PNG o WebP.`);
  }
  if ((info.width || 0) < LADO_MINIMO || (info.height || 0) < LADO_MINIMO) {
    throw new ErrorImagen(`"${nombreOriginal}" es muy pequeña: mínimo ${LADO_MINIMO} × ${LADO_MINIMO} píxeles.`);
  }
  // rotate(): respeta la orientación de las fotos del celular · los metadatos (GPS, cámara) se eliminan
  const base = sharp(buffer, { limitInputPixels: 40_000_000 }).rotate();
  const [grande, miniatura] = await Promise.all([
    base.clone().resize(1200, 1200, { fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toBuffer(),
    base.clone().resize(400, 400, { fit: "cover" }).webp({ quality: 78 }).toBuffer(),
  ]);
  return { grande, miniatura };
}

async function guardar(buffer, productoId, nombreOriginal = "archivo") {
  const { grande, miniatura } = await procesar(buffer, nombreOriginal);
  const nombre = crypto.randomBytes(12).toString("hex");

  if (config.imagenes.almacenamiento === "bd") {
    await pool.query(
      "INSERT INTO archivos_imagen (nombre, producto_id, tipo, bytes, datos) VALUES (?, ?, 'image/webp', ?, ?), (?, ?, 'image/webp', ?, ?)",
      [nombre, productoId, grande.length, grande, `${nombre}-400`, productoId, miniatura.length, miniatura],
    );
    return `${URL_BD}/${nombre}.webp`;
  }

  const carpeta = path.join(config.imagenes.carpeta, String(productoId));
  await fs.mkdir(carpeta, { recursive: true });
  await Promise.all([
    fs.writeFile(path.join(carpeta, `${nombre}.webp`), grande),
    fs.writeFile(path.join(carpeta, `${nombre}-400.webp`), miniatura),
  ]);
  return `${URL_DISCO}/${productoId}/${nombre}.webp`;
}

// Solo borra fotos que este sistema subió (nunca las originales de assets/productos)
async function eliminar(url) {
  const enBd = String(url).match(/^api\/imagenes\/([a-f0-9]{24})\.webp$/);
  if (enBd) {
    await pool.query("DELETE FROM archivos_imagen WHERE nombre IN (?, ?)", [enBd[1], `${enBd[1]}-400`]);
    return;
  }
  const enDisco = String(url).match(/^assets\/productos\/subidas\/(\d+)\/([a-f0-9]{24})\.webp$/);
  if (!enDisco) return;
  const [, productoId, nombre] = enDisco;
  const carpeta = path.join(config.imagenes.carpeta, productoId);
  await Promise.all(
    [`${nombre}.webp`, `${nombre}-400.webp`].map((archivo) => fs.rm(path.join(carpeta, archivo), { force: true })),
  );
}

// URL de la miniatura de 400 px (las fotos originales del catálogo no tienen)
function miniatura(url) {
  const subida = /^assets\/productos\/subidas\//.test(url) || /^api\/imagenes\//.test(url);
  return subida ? String(url).replace(/\.webp$/, "-400.webp") : url;
}

// GET /api/imagenes/:archivo → foto guardada en MySQL (o null)
async function leer(nombre) {
  if (!NOMBRE_ARCHIVO.test(nombre)) return null;
  const [[fila]] = await pool.query("SELECT tipo, datos FROM archivos_imagen WHERE nombre = ?", [nombre]);
  return fila || null;
}

module.exports = { guardar, eliminar, miniatura, leer, ErrorImagen };

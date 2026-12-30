/* =========================================================
   ZAPATO UIB – Almacenamiento de fotos de productos (Paso 21)
   1. Revisa el CONTENIDO real del archivo con sharp (no confía en
      la extensión ni en el tipo que dice el navegador).
   2. Lo convierte a WebP: foto de 1200 px + miniatura de 400 px.
   3. Lo guarda con un nombre aleatorio (nunca el nombre del usuario):
        frontend/assets/productos/subidas/<id-producto>/<aleatorio>.webp
        frontend/assets/productos/subidas/<id-producto>/<aleatorio>-400.webp
   En producción (Paso 26) solo cambia este archivo para usar la nube;
   MySQL guarda únicamente la ruta, nunca la foto.
   ========================================================= */
"use strict";

const fs = require("node:fs/promises");
const path = require("node:path");
const crypto = require("node:crypto");
const sharp = require("sharp");
const config = require("../config/env");

const FORMATOS = ["jpeg", "png", "webp"];
const URL_BASE = "assets/productos/subidas"; // Ruta que se guarda en MySQL (relativa a frontend/)
const LADO_MINIMO = 300;

class ErrorImagen extends Error {
  constructor(mensaje) {
    super(mensaje);
    this.estado = 400;
  }
}

async function guardar(buffer, productoId, nombreOriginal = "archivo") {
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

  const carpeta = path.join(config.imagenes.carpeta, String(productoId));
  await fs.mkdir(carpeta, { recursive: true });
  const nombre = crypto.randomBytes(12).toString("hex");

  // rotate(): respeta la orientación de las fotos del celular · los metadatos (GPS, cámara) se eliminan
  const base = sharp(buffer, { limitInputPixels: 40_000_000 }).rotate();
  await Promise.all([
    base.clone().resize(1200, 1200, { fit: "inside", withoutEnlargement: true }).webp({ quality: 82 })
      .toFile(path.join(carpeta, `${nombre}.webp`)),
    base.clone().resize(400, 400, { fit: "cover" }).webp({ quality: 78 })
      .toFile(path.join(carpeta, `${nombre}-400.webp`)),
  ]);

  return `${URL_BASE}/${productoId}/${nombre}.webp`;
}

// Solo borra archivos que este sistema subió (nunca las fotos originales de assets/productos)
async function eliminar(url) {
  const coincide = String(url).match(/^assets\/productos\/subidas\/(\d+)\/([a-f0-9]{24})\.webp$/);
  if (!coincide) return;
  const [, productoId, nombre] = coincide;
  const carpeta = path.join(config.imagenes.carpeta, productoId);
  await Promise.all(
    [`${nombre}.webp`, `${nombre}-400.webp`].map((archivo) => fs.rm(path.join(carpeta, archivo), { force: true })),
  );
}

module.exports = { guardar, eliminar, ErrorImagen };

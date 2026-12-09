-- =========================================================
-- ZAPATO UIB – Paso 12: datos iniciales
-- Los 8 productos oficiales (mismos de frontend/js/catalogo.js)
-- Ejecutar DESPUÉS de schema.sql, con el usuario root.
-- Se puede volver a ejecutar: primero vacía las tablas del catálogo.
-- =========================================================

USE zapato_uib;

-- Asegura que tildes y ñ se guarden bien aunque se ejecute desde la terminal
SET NAMES utf8mb4;

START TRANSACTION;

SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE producto_colores;
TRUNCATE TABLE producto_tallas;
TRUNCATE TABLE producto_imagenes;
TRUNCATE TABLE productos;
TRUNCATE TABLE categorias;
SET FOREIGN_KEY_CHECKS = 1;

-- ---------- Categorías ----------
INSERT INTO categorias (id, nombre, slug) VALUES
  (1, 'Deportivos', 'deportivos'),
  (2, 'Casual',     'casual'),
  (3, 'Formales',   'formales');

-- ---------- Productos ----------
INSERT INTO productos
  (id, referencia, nombre, slug, descripcion, genero, categoria_id,
   precio, precio_oferta, es_nuevo, destacado, ventas, fecha_publicacion)
VALUES
  (1, 'UIB-H001', 'UIB Runner Black', 'uib-runner-black',
   'Tenis deportivos negros con detalles blancos, suela liviana y diseño para uso diario.',
   'hombre', 1, 189900, 151920, FALSE, TRUE, 58, '2026-11-20'),
  (2, 'UIB-H002', 'UIB Urban White', 'uib-urban-white',
   'Tenis blancos de estilo urbano, ideales para combinar con prendas casuales.',
   'hombre', 2, 169900, NULL, TRUE, FALSE, 41, '2026-12-01'),
  (3, 'UIB-H003', 'UIB Executive Brown', 'uib-executive-brown',
   'Zapato formal de acabado marrón, diseñado para ocasiones especiales y ambientes profesionales.',
   'hombre', 3, 249900, NULL, FALSE, TRUE, 22, '2026-11-10'),
  (4, 'UIB-H004', 'UIB Classic Boots', 'uib-classic-boots',
   'Botas casuales de color negro, con diseño moderno y suela resistente.',
   'hombre', 2, 279900, NULL, TRUE, FALSE, 15, '2026-12-03'),
  (5, 'UIB-M001', 'UIB Bella White', 'uib-bella-white',
   'Tenis femeninos blancos con detalles beige, ideales para un estilo casual y moderno.',
   'mujer', 2, 179900, NULL, FALSE, TRUE, 63, '2026-11-25'),
  (6, 'UIB-M002', 'UIB Elegance Black', 'uib-elegance-black',
   'Tacones negros de diseño elegante para eventos y ocasiones especiales.',
   'mujer', 3, 219900, NULL, TRUE, TRUE, 19, '2026-12-04'),
  (7, 'UIB-M003', 'UIB Summer Sandals', 'uib-summer-sandals',
   'Sandalias beige con diseño ligero, cómodas para uso diario.',
   'mujer', 2, 119900, 101900, FALSE, FALSE, 47, '2026-11-05'),
  (8, 'UIB-M004', 'UIB Sport Pink', 'uib-sport-pink',
   'Tenis deportivos con detalles rosados, diseño moderno y suela acolchada.',
   'mujer', 1, 194900, NULL, TRUE, FALSE, 34, '2026-12-05');

-- ---------- Imágenes (1 por producto; en el Paso 21 se agregan más) ----------
INSERT INTO producto_imagenes (producto_id, url, texto_alt, orden) VALUES
  (1, 'assets/productos/uib-runner-black.webp',    'UIB Runner Black, deportivos, vista lateral',    1),
  (2, 'assets/productos/uib-urban-white.webp',     'UIB Urban White, casual, vista lateral',         1),
  (3, 'assets/productos/uib-executive-brown.webp', 'UIB Executive Brown, formales, vista lateral',   1),
  (4, 'assets/productos/uib-classic-boots.webp',   'UIB Classic Boots, casual, vista lateral',       1),
  (5, 'assets/productos/uib-bella-white.webp',     'UIB Bella White, casual, vista lateral',         1),
  (6, 'assets/productos/uib-elegance-black.webp',  'UIB Elegance Black, formales, vista lateral',    1),
  (7, 'assets/productos/uib-summer-sandals.webp',  'UIB Summer Sandals, casual, vista lateral',      1),
  (8, 'assets/productos/uib-sport-pink.webp',      'UIB Sport Pink, deportivos, vista lateral',      1);

-- ---------- Tallas e inventario (la suma = inventario del catálogo actual) ----------
INSERT INTO producto_tallas (producto_id, talla, stock) VALUES
  -- 1 Runner Black: 24
  (1,38,3),(1,39,3),(1,40,4),(1,41,4),(1,42,4),(1,43,3),(1,44,3),
  -- 2 Urban White: 30
  (2,38,4),(2,39,4),(2,40,5),(2,41,5),(2,42,5),(2,43,4),(2,44,3),
  -- 3 Executive Brown: 12
  (3,39,1),(3,40,2),(3,41,3),(3,42,3),(3,43,2),(3,44,1),
  -- 4 Classic Boots: 4 (pocas unidades)
  (4,39,0),(4,40,1),(4,41,1),(4,42,1),(4,43,1),(4,44,0),
  -- 5 Bella White: 26
  (5,35,3),(5,36,4),(5,37,6),(5,38,6),(5,39,4),(5,40,3),
  -- 6 Elegance Black: 10
  (6,35,1),(6,36,2),(6,37,2),(6,38,2),(6,39,2),(6,40,1),
  -- 7 Summer Sandals: 18
  (7,35,2),(7,36,3),(7,37,4),(7,38,4),(7,39,3),(7,40,2),
  -- 8 Sport Pink: 20
  (8,35,2),(8,36,3),(8,37,4),(8,38,5),(8,39,4),(8,40,2);

-- ---------- Colores ----------
INSERT INTO producto_colores (producto_id, color, nombre, hex) VALUES
  (1, 'negro',  'Negro',  '#0D0D0D'),
  (2, 'blanco', 'Blanco', '#FFFFFF'),
  (3, 'marron', 'Marrón', '#6B3E26'),
  (4, 'negro',  'Negro',  '#0D0D0D'),
  (5, 'blanco', 'Blanco', '#FFFFFF'),
  (5, 'beige',  'Beige',  '#D9C3A5'),
  (6, 'negro',  'Negro',  '#0D0D0D'),
  (7, 'beige',  'Beige',  '#D9C3A5'),
  (8, 'blanco', 'Blanco', '#FFFFFF'),
  (8, 'rosado', 'Rosado', '#E8A5B5');

COMMIT;

-- ---------- Comprobación: 8 filas ----------
SELECT p.id, p.referencia, p.nombre, c.nombre AS categoria, p.genero,
       p.precio, p.precio_oferta,
       SUM(t.stock)                     AS inventario,
       MIN(t.talla)                     AS talla_min,
       MAX(t.talla)                     AS talla_max
FROM productos p
JOIN categorias c      ON c.id = p.categoria_id
JOIN producto_tallas t ON t.producto_id = p.id
GROUP BY p.id
ORDER BY p.id;

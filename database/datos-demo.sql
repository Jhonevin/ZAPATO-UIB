-- =========================================================
-- ZAPATO UIB – Datos de demostración (catálogo)
-- Ejecutar DESPUÉS de database/schema.sql (MySQL Workbench, root).
-- Contiene: categorías, productos, tallas, colores y fotos del catálogo.
-- NO contiene usuarios, pedidos, carritos ni mensajes.
-- =========================================================
USE zapato_uib;
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

INSERT INTO `categorias` (`id`, `nombre`, `slug`, `orden`, `activo`) VALUES (1,'Deportivos','deportivos',1,1);
INSERT INTO `categorias` (`id`, `nombre`, `slug`, `orden`, `activo`) VALUES (2,'Casual','casual',2,1);
INSERT INTO `categorias` (`id`, `nombre`, `slug`, `orden`, `activo`) VALUES (3,'Formales','formales',3,1);
INSERT INTO `categorias` (`id`, `nombre`, `slug`, `orden`, `activo`) VALUES (4,'Botas','botas',4,1);
INSERT INTO `productos` (`id`, `referencia`, `nombre`, `slug`, `descripcion`, `genero`, `categoria_id`, `precio`, `precio_oferta`, `es_nuevo`, `destacado`, `ventas`, `activo`, `fecha_publicacion`, `creado_en`, `actualizado_en`) VALUES (1,'UIB-H001','UIB Runner Black','uib-runner-black','Tenis deportivos negros con detalles blancos, suela liviana y diseño para uso diario.','hombre',1,189900,151920,0,1,82,1,'2026-11-20','2026-12-09 16:24:30','2026-12-31 03:29:19');
INSERT INTO `productos` (`id`, `referencia`, `nombre`, `slug`, `descripcion`, `genero`, `categoria_id`, `precio`, `precio_oferta`, `es_nuevo`, `destacado`, `ventas`, `activo`, `fecha_publicacion`, `creado_en`, `actualizado_en`) VALUES (2,'UIB-H002','UIB Urban White','uib-urban-white','Tenis blancos de estilo urbano, ideales para combinar con prendas casuales.','hombre',2,169900,NULL,1,0,42,1,'2026-12-01','2026-12-09 16:24:30','2026-12-31 03:11:08');
INSERT INTO `productos` (`id`, `referencia`, `nombre`, `slug`, `descripcion`, `genero`, `categoria_id`, `precio`, `precio_oferta`, `es_nuevo`, `destacado`, `ventas`, `activo`, `fecha_publicacion`, `creado_en`, `actualizado_en`) VALUES (3,'UIB-H003','UIB Executive Brown','uib-executive-brown','Zapato formal de acabado marrón, diseñado para ocasiones especiales y ambientes profesionales.','hombre',3,249900,NULL,0,1,22,1,'2026-11-10','2026-12-09 16:24:30','2026-12-09 16:24:30');
INSERT INTO `productos` (`id`, `referencia`, `nombre`, `slug`, `descripcion`, `genero`, `categoria_id`, `precio`, `precio_oferta`, `es_nuevo`, `destacado`, `ventas`, `activo`, `fecha_publicacion`, `creado_en`, `actualizado_en`) VALUES (4,'UIB-H004','UIB Classic Boots','uib-classic-boots','Botas casuales de color negro, con diseño moderno y suela resistente.','hombre',2,279900,NULL,1,0,18,1,'2026-12-03','2026-12-09 16:24:30','2027-01-01 18:24:27');
INSERT INTO `productos` (`id`, `referencia`, `nombre`, `slug`, `descripcion`, `genero`, `categoria_id`, `precio`, `precio_oferta`, `es_nuevo`, `destacado`, `ventas`, `activo`, `fecha_publicacion`, `creado_en`, `actualizado_en`) VALUES (5,'UIB-M001','UIB Bella White','uib-bella-white','Tenis femeninos blancos con detalles beige, ideales para un estilo casual y moderno.','mujer',2,179900,NULL,0,1,70,1,'2026-11-25','2026-12-09 16:24:30','2026-12-31 03:11:05');
INSERT INTO `productos` (`id`, `referencia`, `nombre`, `slug`, `descripcion`, `genero`, `categoria_id`, `precio`, `precio_oferta`, `es_nuevo`, `destacado`, `ventas`, `activo`, `fecha_publicacion`, `creado_en`, `actualizado_en`) VALUES (6,'UIB-M002','UIB Elegance Black','uib-elegance-black','Tacones negros de diseño elegante para eventos y ocasiones especiales.','mujer',3,219900,NULL,1,1,19,1,'2026-12-04','2026-12-09 16:24:30','2026-12-09 16:24:30');
INSERT INTO `productos` (`id`, `referencia`, `nombre`, `slug`, `descripcion`, `genero`, `categoria_id`, `precio`, `precio_oferta`, `es_nuevo`, `destacado`, `ventas`, `activo`, `fecha_publicacion`, `creado_en`, `actualizado_en`) VALUES (7,'UIB-M003','UIB Summer Sandals','uib-summer-sandals','Sandalias beige con diseño ligero, cómodas para uso diario.','mujer',2,119900,101900,0,0,51,1,'2026-11-05','2026-12-09 16:24:30','2027-01-01 18:24:27');
INSERT INTO `productos` (`id`, `referencia`, `nombre`, `slug`, `descripcion`, `genero`, `categoria_id`, `precio`, `precio_oferta`, `es_nuevo`, `destacado`, `ventas`, `activo`, `fecha_publicacion`, `creado_en`, `actualizado_en`) VALUES (8,'UIB-M004','UIB Sport Pink','uib-sport-pink','Tenis deportivos con detalles rosados, diseño moderno y suela acolchada.','mujer',1,194900,NULL,1,0,34,1,'2026-12-05','2026-12-09 16:24:30','2026-12-09 16:24:30');
INSERT INTO `productos` (`id`, `referencia`, `nombre`, `slug`, `descripcion`, `genero`, `categoria_id`, `precio`, `precio_oferta`, `es_nuevo`, `destacado`, `ventas`, `activo`, `fecha_publicacion`, `creado_en`, `actualizado_en`) VALUES (9,'UIB-H005','UIB Trail Black','uib-trail-black','Tenis de montaña con suela de agarre.','hombre',1,219900,NULL,1,0,0,1,'2026-12-27','2026-12-27 15:37:46','2026-12-27 15:37:57');
INSERT INTO `producto_tallas` (`producto_id`, `talla`, `stock`) VALUES (1,38,5);
INSERT INTO `producto_tallas` (`producto_id`, `talla`, `stock`) VALUES (1,39,5);
INSERT INTO `producto_tallas` (`producto_id`, `talla`, `stock`) VALUES (1,40,4);
INSERT INTO `producto_tallas` (`producto_id`, `talla`, `stock`) VALUES (1,41,2);
INSERT INTO `producto_tallas` (`producto_id`, `talla`, `stock`) VALUES (1,42,3);
INSERT INTO `producto_tallas` (`producto_id`, `talla`, `stock`) VALUES (1,43,5);
INSERT INTO `producto_tallas` (`producto_id`, `talla`, `stock`) VALUES (1,44,5);
INSERT INTO `producto_tallas` (`producto_id`, `talla`, `stock`) VALUES (2,38,5);
INSERT INTO `producto_tallas` (`producto_id`, `talla`, `stock`) VALUES (2,39,5);
INSERT INTO `producto_tallas` (`producto_id`, `talla`, `stock`) VALUES (2,40,0);
INSERT INTO `producto_tallas` (`producto_id`, `talla`, `stock`) VALUES (2,41,5);
INSERT INTO `producto_tallas` (`producto_id`, `talla`, `stock`) VALUES (2,42,5);
INSERT INTO `producto_tallas` (`producto_id`, `talla`, `stock`) VALUES (2,43,5);
INSERT INTO `producto_tallas` (`producto_id`, `talla`, `stock`) VALUES (2,44,5);
INSERT INTO `producto_tallas` (`producto_id`, `talla`, `stock`) VALUES (3,39,5);
INSERT INTO `producto_tallas` (`producto_id`, `talla`, `stock`) VALUES (3,40,5);
INSERT INTO `producto_tallas` (`producto_id`, `talla`, `stock`) VALUES (3,41,5);
INSERT INTO `producto_tallas` (`producto_id`, `talla`, `stock`) VALUES (3,42,5);
INSERT INTO `producto_tallas` (`producto_id`, `talla`, `stock`) VALUES (3,43,5);
INSERT INTO `producto_tallas` (`producto_id`, `talla`, `stock`) VALUES (3,44,5);
INSERT INTO `producto_tallas` (`producto_id`, `talla`, `stock`) VALUES (4,39,0);
INSERT INTO `producto_tallas` (`producto_id`, `talla`, `stock`) VALUES (4,40,5);
INSERT INTO `producto_tallas` (`producto_id`, `talla`, `stock`) VALUES (4,41,3);
INSERT INTO `producto_tallas` (`producto_id`, `talla`, `stock`) VALUES (4,42,5);
INSERT INTO `producto_tallas` (`producto_id`, `talla`, `stock`) VALUES (4,43,5);
INSERT INTO `producto_tallas` (`producto_id`, `talla`, `stock`) VALUES (4,44,0);
INSERT INTO `producto_tallas` (`producto_id`, `talla`, `stock`) VALUES (5,35,5);
INSERT INTO `producto_tallas` (`producto_id`, `talla`, `stock`) VALUES (5,36,5);
INSERT INTO `producto_tallas` (`producto_id`, `talla`, `stock`) VALUES (5,37,2);
INSERT INTO `producto_tallas` (`producto_id`, `talla`, `stock`) VALUES (5,38,5);
INSERT INTO `producto_tallas` (`producto_id`, `talla`, `stock`) VALUES (5,39,5);
INSERT INTO `producto_tallas` (`producto_id`, `talla`, `stock`) VALUES (5,40,5);
INSERT INTO `producto_tallas` (`producto_id`, `talla`, `stock`) VALUES (6,35,5);
INSERT INTO `producto_tallas` (`producto_id`, `talla`, `stock`) VALUES (6,36,5);
INSERT INTO `producto_tallas` (`producto_id`, `talla`, `stock`) VALUES (6,37,5);
INSERT INTO `producto_tallas` (`producto_id`, `talla`, `stock`) VALUES (6,38,5);
INSERT INTO `producto_tallas` (`producto_id`, `talla`, `stock`) VALUES (6,39,5);
INSERT INTO `producto_tallas` (`producto_id`, `talla`, `stock`) VALUES (6,40,5);
INSERT INTO `producto_tallas` (`producto_id`, `talla`, `stock`) VALUES (7,35,5);
INSERT INTO `producto_tallas` (`producto_id`, `talla`, `stock`) VALUES (7,36,3);
INSERT INTO `producto_tallas` (`producto_id`, `talla`, `stock`) VALUES (7,37,5);
INSERT INTO `producto_tallas` (`producto_id`, `talla`, `stock`) VALUES (7,38,5);
INSERT INTO `producto_tallas` (`producto_id`, `talla`, `stock`) VALUES (7,39,5);
INSERT INTO `producto_tallas` (`producto_id`, `talla`, `stock`) VALUES (7,40,5);
INSERT INTO `producto_tallas` (`producto_id`, `talla`, `stock`) VALUES (8,35,5);
INSERT INTO `producto_tallas` (`producto_id`, `talla`, `stock`) VALUES (8,36,5);
INSERT INTO `producto_tallas` (`producto_id`, `talla`, `stock`) VALUES (8,37,5);
INSERT INTO `producto_tallas` (`producto_id`, `talla`, `stock`) VALUES (8,38,5);
INSERT INTO `producto_tallas` (`producto_id`, `talla`, `stock`) VALUES (8,39,5);
INSERT INTO `producto_tallas` (`producto_id`, `talla`, `stock`) VALUES (8,40,5);
INSERT INTO `producto_tallas` (`producto_id`, `talla`, `stock`) VALUES (9,40,3);
INSERT INTO `producto_tallas` (`producto_id`, `talla`, `stock`) VALUES (9,41,2);
INSERT INTO `producto_colores` (`producto_id`, `color`, `nombre`, `hex`) VALUES (1,'negro','Negro','#0D0D0D');
INSERT INTO `producto_colores` (`producto_id`, `color`, `nombre`, `hex`) VALUES (2,'blanco','Blanco','#FFFFFF');
INSERT INTO `producto_colores` (`producto_id`, `color`, `nombre`, `hex`) VALUES (3,'marron','Marrón','#6B3E26');
INSERT INTO `producto_colores` (`producto_id`, `color`, `nombre`, `hex`) VALUES (4,'negro','Negro','#0D0D0D');
INSERT INTO `producto_colores` (`producto_id`, `color`, `nombre`, `hex`) VALUES (5,'beige','Beige','#D9C3A5');
INSERT INTO `producto_colores` (`producto_id`, `color`, `nombre`, `hex`) VALUES (5,'blanco','Blanco','#FFFFFF');
INSERT INTO `producto_colores` (`producto_id`, `color`, `nombre`, `hex`) VALUES (6,'negro','Negro','#0D0D0D');
INSERT INTO `producto_colores` (`producto_id`, `color`, `nombre`, `hex`) VALUES (7,'beige','Beige','#D9C3A5');
INSERT INTO `producto_colores` (`producto_id`, `color`, `nombre`, `hex`) VALUES (8,'blanco','Blanco','#FFFFFF');
INSERT INTO `producto_colores` (`producto_id`, `color`, `nombre`, `hex`) VALUES (8,'rosado','Rosado','#E8A5B5');
INSERT INTO `producto_colores` (`producto_id`, `color`, `nombre`, `hex`) VALUES (9,'negro','Negro','#0D0D0D');
INSERT INTO `producto_imagenes` (`id`, `producto_id`, `url`, `texto_alt`, `orden`) VALUES (1,1,'assets/productos/uib-runner-black.webp','UIB Runner Black, deportivos, vista lateral',1);
INSERT INTO `producto_imagenes` (`id`, `producto_id`, `url`, `texto_alt`, `orden`) VALUES (2,2,'assets/productos/uib-urban-white.webp','UIB Urban White, casual, vista lateral',1);
INSERT INTO `producto_imagenes` (`id`, `producto_id`, `url`, `texto_alt`, `orden`) VALUES (3,3,'assets/productos/uib-executive-brown.webp','UIB Executive Brown, formales, vista lateral',1);
INSERT INTO `producto_imagenes` (`id`, `producto_id`, `url`, `texto_alt`, `orden`) VALUES (4,4,'assets/productos/uib-classic-boots.webp','UIB Classic Boots, casual, vista lateral',1);
INSERT INTO `producto_imagenes` (`id`, `producto_id`, `url`, `texto_alt`, `orden`) VALUES (5,5,'assets/productos/uib-bella-white.webp','UIB Bella White, casual, vista lateral',1);
INSERT INTO `producto_imagenes` (`id`, `producto_id`, `url`, `texto_alt`, `orden`) VALUES (6,6,'assets/productos/uib-elegance-black.webp','UIB Elegance Black, formales, vista lateral',1);
INSERT INTO `producto_imagenes` (`id`, `producto_id`, `url`, `texto_alt`, `orden`) VALUES (7,7,'assets/productos/uib-summer-sandals.webp','UIB Summer Sandals, casual, vista lateral',1);
INSERT INTO `producto_imagenes` (`id`, `producto_id`, `url`, `texto_alt`, `orden`) VALUES (8,8,'assets/productos/uib-sport-pink.webp','UIB Sport Pink, deportivos, vista lateral',1);
INSERT INTO `producto_imagenes` (`id`, `producto_id`, `url`, `texto_alt`, `orden`) VALUES (20,9,'assets/productos/uib-runner-black.webp','UIB Trail Black',1);

SET FOREIGN_KEY_CHECKS = 1;

-- Comprobación
SELECT COUNT(*) AS productos FROM productos;

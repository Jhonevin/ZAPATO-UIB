-- =========================================================
-- ZAPATO UIB – Paso 12: estructura de la base de datos
-- Motor: MySQL 8.4 LTS · InnoDB · utf8mb4
-- Ejecutar en MySQL Workbench con el usuario root.
-- ⚠ SOLO DESARROLLO: borra y vuelve a crear la base de datos.
--   Nunca ejecutar en producción.
-- =========================================================

DROP DATABASE IF EXISTS zapato_uib;

CREATE DATABASE zapato_uib
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;

USE zapato_uib;

-- ---------------------------------------------------------
-- 1. usuarios (clientes y administradores)
-- ---------------------------------------------------------
CREATE TABLE usuarios (
  id               INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre           VARCHAR(60)  NOT NULL,
  correo           VARCHAR(120) NOT NULL,
  contrasena_hash  VARCHAR(255) NOT NULL COMMENT 'Hash bcrypt, nunca la contraseña real',
  rol              ENUM('cliente','admin') NOT NULL DEFAULT 'cliente',
  activo           BOOLEAN      NOT NULL DEFAULT TRUE,
  sesion_version   INT UNSIGNED NOT NULL DEFAULT 0 COMMENT 'Paso 23: sube al cambiar la contraseña',
  creado_en        DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uq_usuarios_correo UNIQUE (correo)
) ENGINE=InnoDB;

-- ---------------------------------------------------------
-- 2. categorias
-- ---------------------------------------------------------
CREATE TABLE categorias (
  id      TINYINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre  VARCHAR(40) NOT NULL,
  slug    VARCHAR(40) NOT NULL COMMENT 'Clave usada en la URL y en el frontend',
  orden   TINYINT UNSIGNED NOT NULL DEFAULT 0 COMMENT 'Orden en el menú (Paso 20)',
  activo  BOOLEAN NOT NULL DEFAULT TRUE,
  CONSTRAINT uq_categorias_slug UNIQUE (slug)
) ENGINE=InnoDB;

-- ---------------------------------------------------------
-- 3. productos
-- ---------------------------------------------------------
CREATE TABLE productos (
  id                 INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  referencia         VARCHAR(20)  NOT NULL,
  nombre             VARCHAR(80)  NOT NULL,
  slug               VARCHAR(80)  NOT NULL,
  descripcion        TEXT         NOT NULL,
  genero             ENUM('hombre','mujer') NOT NULL,
  categoria_id       TINYINT UNSIGNED NOT NULL,
  precio             INT UNSIGNED NOT NULL COMMENT 'Pesos colombianos, sin decimales',
  precio_oferta      INT UNSIGNED NULL     COMMENT 'NULL = sin oferta',
  es_nuevo           BOOLEAN      NOT NULL DEFAULT FALSE,
  destacado          BOOLEAN      NOT NULL DEFAULT FALSE,
  ventas             INT UNSIGNED NOT NULL DEFAULT 0 COMMENT 'Para "Más vendidos"',
  activo             BOOLEAN      NOT NULL DEFAULT TRUE COMMENT 'FALSE = oculto (no se borra si ya se vendió)',
  fecha_publicacion  DATE         NOT NULL DEFAULT (CURRENT_DATE),
  creado_en          DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uq_productos_referencia UNIQUE (referencia),
  CONSTRAINT uq_productos_slug       UNIQUE (slug),
  CONSTRAINT fk_productos_categoria  FOREIGN KEY (categoria_id)
    REFERENCES categorias (id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT ck_productos_precio  CHECK (precio > 0),
  CONSTRAINT ck_productos_oferta  CHECK (precio_oferta IS NULL OR (precio_oferta > 0 AND precio_oferta < precio)),
  INDEX ix_productos_filtro (activo, genero, categoria_id),
  INDEX ix_productos_oferta (precio_oferta)
) ENGINE=InnoDB;

-- ---------------------------------------------------------
-- 4. producto_imagenes (varias fotos por producto, Paso 21)
-- ---------------------------------------------------------
CREATE TABLE producto_imagenes (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  producto_id  INT UNSIGNED NOT NULL,
  url          VARCHAR(255) NOT NULL COMMENT 'Ruta relativa desde frontend/',
  texto_alt    VARCHAR(150) NOT NULL,
  orden        TINYINT UNSIGNED NOT NULL DEFAULT 1 COMMENT '1 = foto principal',
  CONSTRAINT fk_imagenes_producto FOREIGN KEY (producto_id)
    REFERENCES productos (id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT uq_imagenes_orden UNIQUE (producto_id, orden)
) ENGINE=InnoDB;

-- ---------------------------------------------------------
-- 5. producto_tallas (inventario por talla)
-- ---------------------------------------------------------
CREATE TABLE producto_tallas (
  producto_id  INT UNSIGNED      NOT NULL,
  talla        TINYINT UNSIGNED  NOT NULL,
  stock        SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (producto_id, talla),
  CONSTRAINT fk_tallas_producto FOREIGN KEY (producto_id)
    REFERENCES productos (id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT ck_tallas_rango CHECK (talla BETWEEN 30 AND 50)
) ENGINE=InnoDB;

-- ---------------------------------------------------------
-- 6. producto_colores
-- ---------------------------------------------------------
CREATE TABLE producto_colores (
  producto_id  INT UNSIGNED NOT NULL,
  color        VARCHAR(20)  NOT NULL COMMENT 'Clave sin tildes: negro, marron...',
  nombre       VARCHAR(30)  NOT NULL COMMENT 'Texto visible: Negro, Marrón...',
  hex          CHAR(7)      NOT NULL,
  PRIMARY KEY (producto_id, color),
  CONSTRAINT fk_colores_producto FOREIGN KEY (producto_id)
    REFERENCES productos (id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT ck_colores_hex CHECK (hex REGEXP '^#[0-9A-Fa-f]{6}$')
) ENGINE=InnoDB;

-- ---------------------------------------------------------
-- 7. pedidos
-- ---------------------------------------------------------
CREATE TABLE pedidos (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  numero          VARCHAR(20)  NOT NULL COMMENT 'UIB-AAAAMMDD-NNNN',
  usuario_id      INT UNSIGNED NULL     COMMENT 'NULL = compra como invitado',
  nombre_cliente  VARCHAR(60)  NOT NULL,
  correo          VARCHAR(120) NOT NULL,
  telefono        VARCHAR(20)  NOT NULL,
  direccion       VARCHAR(150) NOT NULL,
  ciudad          VARCHAR(60)  NOT NULL,
  departamento    VARCHAR(40)  NOT NULL DEFAULT '',
  barrio          VARCHAR(60)  NULL,
  indicaciones    VARCHAR(200) NULL,
  envio           ENUM('estandar','express') NOT NULL DEFAULT 'estandar',
  metodo_pago     ENUM('demo','transferencia','contraentrega') NOT NULL DEFAULT 'demo',
  subtotal        INT UNSIGNED NOT NULL,
  descuento       INT UNSIGNED NOT NULL DEFAULT 0,
  costo_envio     INT UNSIGNED NOT NULL DEFAULT 0,
  total           INT UNSIGNED NOT NULL,
  estado          ENUM('pendiente','pagado','enviado','entregado','cancelado') NOT NULL DEFAULT 'pendiente',
  creado_en       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uq_pedidos_numero  UNIQUE (numero),
  CONSTRAINT fk_pedidos_usuario FOREIGN KEY (usuario_id)
    REFERENCES usuarios (id) ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT ck_pedidos_total   CHECK (total = subtotal - descuento + costo_envio),
  INDEX ix_pedidos_estado (estado, creado_en)
) ENGINE=InnoDB;

-- ---------------------------------------------------------
-- 8. pedido_detalle (copia nombre y precio al momento de comprar)
-- ---------------------------------------------------------
CREATE TABLE pedido_detalle (
  id               INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  pedido_id        INT UNSIGNED     NOT NULL,
  producto_id      INT UNSIGNED     NOT NULL,
  nombre_producto  VARCHAR(80)      NOT NULL,
  talla            TINYINT UNSIGNED NOT NULL,
  color            VARCHAR(20)      NOT NULL,
  cantidad         TINYINT UNSIGNED NOT NULL,
  precio_unitario  INT UNSIGNED     NOT NULL,
  CONSTRAINT fk_detalle_pedido   FOREIGN KEY (pedido_id)
    REFERENCES pedidos (id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_detalle_producto FOREIGN KEY (producto_id)
    REFERENCES productos (id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT ck_detalle_cantidad CHECK (cantidad BETWEEN 1 AND 10)
) ENGINE=InnoDB;

-- ---------------------------------------------------------
-- 12. auditoria (acciones del panel administrativo, Paso 20)
-- ---------------------------------------------------------
CREATE TABLE auditoria (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  usuario_id  INT UNSIGNED NULL,
  accion      VARCHAR(40)  NOT NULL COMMENT 'crear, editar, activar, desactivar, stock, estado...',
  entidad     VARCHAR(30)  NOT NULL COMMENT 'producto, categoria, pedido, cliente',
  entidad_id  VARCHAR(30)  NOT NULL,
  detalle     VARCHAR(255) NOT NULL DEFAULT '',
  ip          VARCHAR(45)  NULL,
  creado_en   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_auditoria_usuario FOREIGN KEY (usuario_id)
    REFERENCES usuarios (id) ON UPDATE CASCADE ON DELETE SET NULL,
  INDEX ix_auditoria_fecha (creado_en),
  INDEX ix_auditoria_entidad (entidad, entidad_id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------
-- 10. carrito_items (carrito de cada usuario, Paso 17)
-- ---------------------------------------------------------
CREATE TABLE carrito_items (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  usuario_id      INT UNSIGNED     NOT NULL,
  producto_id     INT UNSIGNED     NOT NULL,
  talla           TINYINT UNSIGNED NOT NULL,
  color           VARCHAR(20)      NOT NULL,
  cantidad        TINYINT UNSIGNED NOT NULL,
  creado_en       DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en  DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uq_carrito_linea UNIQUE (usuario_id, producto_id, talla, color),
  CONSTRAINT fk_carrito_usuario FOREIGN KEY (usuario_id)
    REFERENCES usuarios (id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_carrito_producto FOREIGN KEY (producto_id)
    REFERENCES productos (id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT ck_carrito_cantidad CHECK (cantidad BETWEEN 1 AND 10)
) ENGINE=InnoDB;

-- ---------------------------------------------------------
-- 9. mensajes_contacto (formulario de contacto)
-- ---------------------------------------------------------
CREATE TABLE mensajes_contacto (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre     VARCHAR(60)  NOT NULL,
  correo     VARCHAR(120) NOT NULL,
  asunto     ENUM('pedido','cambio','producto','otro') NOT NULL,
  mensaje    TEXT         NOT NULL,
  leido      BOOLEAN      NOT NULL DEFAULT FALSE,
  creado_en  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX ix_mensajes_leido (leido, creado_en)
) ENGINE=InnoDB;

-- ---------------------------------------------------------
-- 12. archivos_imagen (Paso 25: fotos del panel guardadas en MySQL)
-- ---------------------------------------------------------
CREATE TABLE archivos_imagen (
  nombre       VARCHAR(40)  NOT NULL PRIMARY KEY COMMENT 'Aleatorio: 24 hex, o 24 hex + -400 (miniatura)',
  producto_id  INT UNSIGNED NOT NULL,
  tipo         VARCHAR(30)  NOT NULL DEFAULT 'image/webp',
  bytes        INT UNSIGNED NOT NULL,
  datos        MEDIUMBLOB   NOT NULL,
  creado_en    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX ix_archivos_producto (producto_id),
  CONSTRAINT fk_archivos_producto FOREIGN KEY (producto_id)
    REFERENCES productos (id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Comprobación rápida: deben aparecer 12 tablas
SHOW TABLES;

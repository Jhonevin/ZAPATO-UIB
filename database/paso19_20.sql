-- =========================================================
-- ZAPATO UIB – Pasos 19 y 20: panel administrativo
-- Ejecutar UNA sola vez en MySQL Workbench con root,
-- sobre la base zapato_uib que ya tiene datos.
-- (Si creas la base desde cero, schema.sql ya incluye estos cambios.)
-- =========================================================

USE zapato_uib;

-- ---------------------------------------------------------
-- Categorías: el administrador puede ordenarlas y desactivarlas
-- ---------------------------------------------------------
ALTER TABLE categorias
  ADD COLUMN orden  TINYINT UNSIGNED NOT NULL DEFAULT 0    AFTER slug,
  ADD COLUMN activo BOOLEAN          NOT NULL DEFAULT TRUE AFTER orden;

UPDATE categorias SET orden = id;

-- ---------------------------------------------------------
-- Auditoría: quién hizo qué y cuándo en el panel
-- (las filas nunca se editan ni se borran desde la aplicación)
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS auditoria (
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

-- Comprobación
SHOW TABLES;
DESCRIBE categorias;

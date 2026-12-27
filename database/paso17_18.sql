-- =========================================================
-- ZAPATO UIB – Pasos 17 y 18: carrito en el servidor y pedidos
-- Ejecutar UNA sola vez en MySQL Workbench con root,
-- sobre la base zapato_uib que ya tiene datos.
-- (Si creas la base desde cero, schema.sql ya incluye estos cambios.)
-- =========================================================

USE zapato_uib;

-- ---------------------------------------------------------
-- Paso 17: carrito de cada usuario guardado en MySQL
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS carrito_items (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  usuario_id      INT UNSIGNED     NOT NULL,
  producto_id     INT UNSIGNED     NOT NULL,
  talla           TINYINT UNSIGNED NOT NULL,
  color           VARCHAR(20)      NOT NULL,
  cantidad        TINYINT UNSIGNED NOT NULL,
  creado_en       DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en  DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  -- El mismo zapato en la misma talla y color es UNA sola línea
  CONSTRAINT uq_carrito_linea UNIQUE (usuario_id, producto_id, talla, color),
  CONSTRAINT fk_carrito_usuario FOREIGN KEY (usuario_id)
    REFERENCES usuarios (id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_carrito_producto FOREIGN KEY (producto_id)
    REFERENCES productos (id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT ck_carrito_cantidad CHECK (cantidad BETWEEN 1 AND 10)
) ENGINE=InnoDB;

-- ---------------------------------------------------------
-- Paso 18: datos completos de envío y pago en los pedidos
-- ---------------------------------------------------------
ALTER TABLE pedidos
  MODIFY numero VARCHAR(20) NOT NULL COMMENT 'UIB-AAAAMMDD-NNNN',
  ADD COLUMN departamento VARCHAR(40)  NOT NULL DEFAULT '' AFTER ciudad,
  ADD COLUMN barrio       VARCHAR(60)  NULL AFTER departamento,
  ADD COLUMN indicaciones VARCHAR(200) NULL AFTER barrio,
  ADD COLUMN metodo_pago  ENUM('demo','transferencia','contraentrega') NOT NULL DEFAULT 'demo' AFTER envio;

-- Comprobación
SHOW TABLES;
DESCRIBE pedidos;

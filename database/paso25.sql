-- =========================================================
-- ZAPATO UIB – Paso 25: fotos guardadas en la base de datos
-- Ejecutar UNA sola vez en MySQL Workbench con root.
-- (Si creas la base desde cero, schema.sql ya incluye esta tabla.)
--
-- En producción el hosting gratis (Render) borra los archivos subidos
-- cada vez que se reinicia. Con ALMACENAMIENTO_IMAGENES=bd las fotos
-- del panel se guardan aquí y la API las entrega en /api/imagenes/...
-- En desarrollo puedes seguir usando la carpeta (no cambia nada).
-- =========================================================

USE zapato_uib;

CREATE TABLE IF NOT EXISTS archivos_imagen (
  nombre       VARCHAR(40)  NOT NULL PRIMARY KEY COMMENT 'Aleatorio: 24 hex, o 24 hex + -400 (miniatura)',
  producto_id  INT UNSIGNED NOT NULL,
  tipo         VARCHAR(30)  NOT NULL DEFAULT 'image/webp',
  bytes        INT UNSIGNED NOT NULL,
  datos        MEDIUMBLOB   NOT NULL,
  creado_en    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX ix_archivos_producto (producto_id),
  CONSTRAINT fk_archivos_producto FOREIGN KEY (producto_id)
    REFERENCES productos (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- El usuario de la API (zapato_app) ya tiene SELECT, INSERT, UPDATE y DELETE
-- sobre toda la base zapato_uib (database/usuario_app.sql): no hace falta GRANT.

-- Comprobación: debe aparecer archivos_imagen (12 tablas)
SHOW TABLES;

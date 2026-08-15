-- ============================================================
-- AQUATIX - ACTUALIZACIÓN a v2 (multi-sede + solicitudes evaluativa)
-- Ejecuta esto en phpMyAdmin, dentro de tu base "aquatix" ya existente,
-- en la pestaña SQL (la de la base de datos, no la del servidor).
-- NO borra tu usuario administrador ni nada de lo que ya tenías.
-- ============================================================

USE aquatix;

-- 1) Tabla de sedes
CREATE TABLE IF NOT EXISTS sedes (
    id         INT AUTO_INCREMENT PRIMARY KEY,
    nombre     VARCHAR(100) NOT NULL UNIQUE,
    direccion  VARCHAR(200),
    estado     ENUM('activo','inactivo') NOT NULL DEFAULT 'activo'
);

INSERT INTO sedes (nombre) VALUES
('San Rafael'),('Cumbayá'),('San Bartolo'),('Calderón'),('El Bosque'),('Monteserrín');

-- 2) Agregar "slug" a actividades y emparejar tus 3 actividades de ejemplo
--    con las páginas del sitio (si ya las borraste o cambiaste el nombre,
--    no pasa nada, solo no se va a actualizar esa fila en particular)
ALTER TABLE actividades ADD COLUMN slug VARCHAR(30) NULL UNIQUE AFTER nombre;

UPDATE actividades SET nombre = 'Estimulación Acuática Infantil', slug = 'estimulacion'
    WHERE nombre = 'Estimulación Acuática';

UPDATE actividades SET nombre = 'Natación Recreativa Para Niños', slug = 'recreativa'
    WHERE nombre = 'Recreación Acuática';

UPDATE actividades SET nombre = 'Natación Formativa Para Niños', slug = 'formativa'
    WHERE nombre = 'Formación Acuática';

-- Si ya tenías una actividad de adultos, esto no la duplicará (slug es único)
INSERT INTO actividades (nombre, slug, descripcion)
SELECT 'Natación Para Adultos Desde Cero', 'adultos', 'Clases personalizadas para adultos sin experiencia previa'
WHERE NOT EXISTS (SELECT 1 FROM actividades WHERE slug = 'adultos');

-- 3) Agregar "sede_id" a horarios (como todavía tienes 0 horarios, es seguro)
ALTER TABLE horarios ADD COLUMN sede_id INT NULL AFTER actividad_id;
ALTER TABLE horarios ADD CONSTRAINT fk_horarios_sede FOREIGN KEY (sede_id) REFERENCES sedes(id);

-- 4) Tabla de solicitudes de clase evaluativa (gente nueva, sin cuenta)
CREATE TABLE IF NOT EXISTS solicitudes_evaluativa (
    id                       INT AUTO_INCREMENT PRIMARY KEY,
    actividad_id             INT NOT NULL,
    sede_id                  INT NOT NULL,
    horario_id               INT NOT NULL,
    nombre_alumno            VARCHAR(100) NOT NULL,
    apellido_alumno          VARCHAR(100) NOT NULL,
    edad                     INT NOT NULL,
    nombre_representante     VARCHAR(100),
    apellido_representante   VARCHAR(100),
    celular                  VARCHAR(20) NOT NULL,
    correo                   VARCHAR(150) NOT NULL,
    comentario               VARCHAR(500),
    estado                   ENUM('pendiente','contactado','convertido','descartado') NOT NULL DEFAULT 'pendiente',
    fecha_solicitud          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (actividad_id) REFERENCES actividades(id),
    FOREIGN KEY (sede_id)      REFERENCES sedes(id),
    FOREIGN KEY (horario_id)   REFERENCES horarios(id)
);

-- Listo. Revisa la pestaña "Estructura" de la base "aquatix": debe haber
-- 8 tablas en total ahora (se agregaron sedes y solicitudes_evaluativa).

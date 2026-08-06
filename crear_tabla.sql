-- ============================================================
-- AQUATIX - Base de datos completa (v2: multi-sede)
-- Ejecuta esto en phpMyAdmin > pestaña SQL
-- Úsalo solo para una instalación NUEVA desde cero.
-- Si ya tenías la base de datos creada, usa "actualizar_bd_v2.sql" en su lugar.
-- ============================================================

CREATE DATABASE IF NOT EXISTS aquatix CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
USE aquatix;

-- ------------------------------------------------------------
-- USUARIOS (clientes ya registrados con cuenta + administradores)
-- El campo "usuario" usa collation utf8mb4_bin para que el
-- login sea CASE SENSITIVE (ej: "Daniel" y "daniel" son distintos)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS usuarios (
    id       INT AUTO_INCREMENT PRIMARY KEY,
    nombre   VARCHAR(100) NOT NULL,
    usuario  VARCHAR(50)  COLLATE utf8mb4_bin NOT NULL UNIQUE,
    correo   VARCHAR(150) NOT NULL UNIQUE,
    clave    VARCHAR(255) NOT NULL,
    rol      ENUM('admin','usuario') NOT NULL DEFAULT 'usuario',
    fecha    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ------------------------------------------------------------
-- LOG DE ACCESOS
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS log_accesos (
    id        INT AUTO_INCREMENT PRIMARY KEY,
    usuario   VARCHAR(50)  NOT NULL,
    estado    ENUM('exitoso','fallido') NOT NULL,
    ip        VARCHAR(45),
    fecha     TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ------------------------------------------------------------
-- SEDES (las 6 sucursales de Aquatix)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS sedes (
    id         INT AUTO_INCREMENT PRIMARY KEY,
    nombre     VARCHAR(100) NOT NULL UNIQUE,
    direccion  VARCHAR(200),
    estado     ENUM('activo','inactivo') NOT NULL DEFAULT 'activo'
);

-- ------------------------------------------------------------
-- DOCENTES (instructores)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS docentes (
    id            INT AUTO_INCREMENT PRIMARY KEY,
    nombre        VARCHAR(100) NOT NULL,
    especialidad  VARCHAR(100),
    estado        ENUM('activo','inactivo') NOT NULL DEFAULT 'activo'
);

-- ------------------------------------------------------------
-- ACTIVIDADES (los 4 servicios/programas que ofrece la escuela)
-- "slug" es el identificador usado por las páginas públicas
-- (servicio-estimulacion.html, servicio-formativa.html, etc.)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS actividades (
    id           INT AUTO_INCREMENT PRIMARY KEY,
    nombre       VARCHAR(100) NOT NULL,
    slug         VARCHAR(30)  NOT NULL UNIQUE,
    descripcion  VARCHAR(255),
    estado       ENUM('activo','inactivo') NOT NULL DEFAULT 'activo'
);

-- ------------------------------------------------------------
-- HORARIOS (fecha + día + hora + docente + actividad + SEDE + cupo)
-- "fecha" es la fecha real de calendario en la que se dicta esa
-- clase (ej: 2026-07-15). "dia_semana" se conserva como etiqueta
-- (ej: "Miércoles") para mostrarla junto a la fecha sin tener que
-- calcularla cada vez.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS horarios (
    id            INT AUTO_INCREMENT PRIMARY KEY,
    fecha         DATE NOT NULL,
    dia_semana    ENUM('Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo') NOT NULL,
    hora_inicio   TIME NOT NULL,
    hora_fin      TIME NOT NULL,
    docente_id    INT NOT NULL,
    actividad_id  INT NOT NULL,
    sede_id       INT NOT NULL,
    cupo_maximo   INT NOT NULL DEFAULT 8,
    estado        ENUM('activo','inactivo') NOT NULL DEFAULT 'activo',
    FOREIGN KEY (docente_id)   REFERENCES docentes(id),
    FOREIGN KEY (actividad_id) REFERENCES actividades(id),
    FOREIGN KEY (sede_id)      REFERENCES sedes(id),
    INDEX idx_horarios_fecha (fecha)
);

-- ------------------------------------------------------------
-- RESERVAS (clases que agenda un cliente YA REGISTRADO con cuenta)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS reservas (
    id             INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id     INT NOT NULL,
    horario_id     INT NOT NULL,
    estado         ENUM('confirmada','cancelada') NOT NULL DEFAULT 'confirmada',
    fecha_reserva  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
    FOREIGN KEY (horario_id) REFERENCES horarios(id),
    UNIQUE KEY uq_usuario_horario (usuario_id, horario_id)
);

-- ------------------------------------------------------------
-- SOLICITUDES DE CLASE EVALUATIVA
-- Esto lo llena gente NUEVA (sin cuenta todavía) desde las páginas
-- de servicio (servicio-estimulacion.html, etc). El admin las revisa
-- y decide si las contacta / convierte en cliente.
-- ------------------------------------------------------------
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

-- ============================================================
-- CÓMO CREAR TU PRIMER ADMINISTRADOR
-- ============================================================
-- 1) Regístrate normalmente desde registro.html (queda como rol 'usuario').
-- 2) Luego ejecuta esto en phpMyAdmin para volverlo administrador,
--    reemplazando 'tu_usuario' por el usuario que registraste:
--
--    UPDATE usuarios SET rol = 'admin' WHERE usuario = 'tu_usuario';
-- ============================================================

-- ------------------------------------------------------------
-- DATOS DE EJEMPLO (opcional, puedes borrar estas líneas)
-- ------------------------------------------------------------
INSERT INTO sedes (nombre) VALUES
('San Rafael'),('Cumbayá'),('San Bartolo'),('Calderón'),('El Bosque'),('Monteserrín');

INSERT INTO docentes (nombre, especialidad) VALUES
('Carlos Mendoza', 'Natación competitiva'),
('Andrea Torres', 'Estimulación acuática infantil'),
('Luis Paredes', 'Técnicas de nado avanzado');

INSERT INTO actividades (nombre, slug, descripcion) VALUES
('Estimulación Acuática Infantil', 'estimulacion', 'Clases para bebés y niños de 5 meses a 3 años'),
('Natación Recreativa Para Niños', 'recreativa',   'Juegos y dinámicas acuáticas para niños de 3 a 5 años'),
('Natación Formativa Para Niños',  'formativa',    'Natación desde cero hasta perfeccionamiento, de 6 a 12 años'),
('Natación Para Adultos Desde Cero', 'adultos',    'Clases personalizadas para adultos sin experiencia previa');

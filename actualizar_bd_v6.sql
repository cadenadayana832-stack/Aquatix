-- ============================================================
-- v6: Tarjetas editables de "Nuestros Cursos" (inicio) +
--     mensajes del formulario de Contacto guardados en BD
-- ============================================================

-- Tarjetas de la sección "Nuestros Cursos" del index.html.
-- El administrador podrá agregar, editar, quitar y reordenarlas.
CREATE TABLE IF NOT EXISTS home_cursos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    titulo VARCHAR(150) NOT NULL,
    descripcion VARCHAR(500) NOT NULL,
    imagen VARCHAR(255) NOT NULL,
    enlace VARCHAR(255) NOT NULL DEFAULT '#',
    orden INT NOT NULL DEFAULT 0,
    estado ENUM('activo','inactivo') NOT NULL DEFAULT 'activo',
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Se cargan las 3 tarjetas que ya tenías en el sitio, para que no
-- desaparezca nada al activar la versión editable.
INSERT INTO home_cursos (titulo, descripcion, imagen, enlace, orden) VALUES
('Natación Para Niños',
 'Estimulación, formación y recreación acuática para todas las edades, desde bebés hasta los 12 años.',
 'img/inicio-ninos.jpg', 'servicios.html?categoria=ninos', 1),
('Natación Para Adultos',
 'Aprende a nadar desde cero o perfecciona tu técnica, sin importar tu edad ni experiencia previa.',
 'img/inicio-adultos.jpg', 'servicios.html?categoria=adultos', 2),
('Clases Evaluativas',
 'Reserva tu primera clase de evaluación para conocer el nivel de natación antes de elegir tu plan.',
 'img/inicio-evaluativa.jpg', 'servicio-estimulacion.html', 3);

-- Mensajes que llegan del formulario "Contacto y Horarios" del inicio.
CREATE TABLE IF NOT EXISTS contactos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(150) NOT NULL,
    correo VARCHAR(150) NOT NULL,
    mensaje VARCHAR(1000) NOT NULL,
    estado ENUM('nuevo','contactado') NOT NULL DEFAULT 'nuevo',
    fecha TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

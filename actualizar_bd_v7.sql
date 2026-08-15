-- ============================================================
-- v7: Imagen para cada actividad (para poder mostrarla como
--     tarjeta con foto en el panel de administrador)
-- ============================================================
ALTER TABLE actividades
    ADD COLUMN imagen VARCHAR(255) NULL AFTER descripcion;

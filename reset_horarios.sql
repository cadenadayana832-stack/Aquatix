-- ============================================================
-- AQUATIX - Reinicio de horarios
-- Ejecuta esto en la pestaña SQL de tu base "aquatix"
--
-- ⚠️ ESTO BORRA:
--   - Todas las filas de la tabla "horarios" (los horarios viejos
--     creados a mano o con seed_datos.php).
--   - Las reservas y solicitudes de clase evaluativa QUE APUNTEN
--     a esos horarios (no se pueden borrar los horarios sin borrar
--     antes lo que depende de ellos).
--
-- Úsalo solo si los datos que tienes ahora son de PRUEBA.
-- Si ya tienes solicitudes/reservas reales que quieres conservar,
-- avísame y hacemos un borrado más selectivo en vez de este.
-- ============================================================

USE aquatix;

-- 1) Borrar lo que depende de horarios
DELETE FROM reservas;
DELETE FROM solicitudes_evaluativa;

-- 2) Borrar todos los horarios viejos
DELETE FROM horarios;

-- 3) Reiniciar el contador de autoincremento (opcional, deja los IDs limpios)
ALTER TABLE horarios AUTO_INCREMENT = 1;

-- 4) Llave única para que la generación automática nunca duplique horarios
--    (si ya la habías creado antes con actualizar_bd_v6.sql, este paso
--    dará error de "Duplicate key name" y está bien, ignóralo)
ALTER TABLE horarios
    ADD UNIQUE KEY uq_horarios_slot (actividad_id, sede_id, fecha, hora_inicio);

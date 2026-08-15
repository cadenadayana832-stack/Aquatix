-- ============================================================
-- AQUATIX - Limpieza de horarios duplicados (versión con fecha real)
-- Esto pasa porque "horarios_iniciales.sql" se ejecutó más de una vez.
-- Ejecuta esto en la pestaña SQL de tu base "aquatix".
--
-- Es seguro incluso si ya hiciste solicitudes de prueba: antes de
-- borrar las copias repetidas, reubica cualquier solicitud que
-- apuntara a una de ellas, hacia la copia original que se conserva.
-- ============================================================

USE aquatix;

SELECT COUNT(*) AS total_antes FROM horarios;

CREATE TEMPORARY TABLE mapa_horarios AS
SELECT h1.id AS id_copia, MIN(h2.id) AS id_original
FROM horarios h1
JOIN horarios h2
  ON h1.fecha        = h2.fecha
 AND h1.hora_inicio  = h2.hora_inicio
 AND h1.hora_fin     = h2.hora_fin
 AND h1.docente_id   = h2.docente_id
 AND h1.actividad_id = h2.actividad_id
 AND h1.sede_id      = h2.sede_id
GROUP BY h1.id;

UPDATE solicitudes_evaluativa se
JOIN mapa_horarios m ON se.horario_id = m.id_copia
SET se.horario_id = m.id_original
WHERE m.id_copia <> m.id_original;

UPDATE reservas r
JOIN mapa_horarios m ON r.horario_id = m.id_copia
SET r.horario_id = m.id_original
WHERE m.id_copia <> m.id_original;

DELETE h FROM horarios h
JOIN mapa_horarios m ON h.id = m.id_copia
WHERE m.id_copia <> m.id_original;

DROP TEMPORARY TABLE mapa_horarios;

SELECT COUNT(*) AS total_despues FROM horarios;

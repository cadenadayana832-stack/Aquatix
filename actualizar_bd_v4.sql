-- ============================================================
-- AQUATIX - Actualización v4: calendario con fechas reales
-- Ejecuta esto en la pestaña SQL de tu base "aquatix"
-- ============================================================
-- ANTES: un horario era "Lunes 13:45" y se repetía para siempre,
--        sin fecha concreta.
-- AHORA: cada horario tiene además una FECHA exacta (columna
--        "fecha"). Así, en las páginas de servicio se puede
--        mostrar un calendario real y la persona elige el día
--        exacto en el que quiere su clase evaluativa.
--
-- "dia_semana" se mantiene (no se borra) porque se sigue usando
-- para mostrarlo como etiqueta junto a la fecha y para no romper
-- datos ni pantallas que ya lo leen.
-- ============================================================

USE aquatix;

ALTER TABLE horarios
    ADD COLUMN fecha DATE NULL AFTER dia_semana;

-- Si ya tenías horarios creados (sin fecha), esta actualización
-- les asigna la PRÓXIMA fecha de calendario que coincide con su
-- día de la semana, para que no se queden "huérfanos" sin fecha.
-- Puedes correr esto una sola vez, justo después del ALTER TABLE.
UPDATE horarios
SET fecha = DATE_ADD(
    CURDATE(),
    INTERVAL (
        (7 + FIELD(dia_semana,'Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo') - 1
         - WEEKDAY(CURDATE())) % 7
    ) DAY
)
WHERE fecha IS NULL;

-- A partir de ahora, la columna "fecha" es obligatoria para
-- cualquier horario nuevo que cree el panel de administrador.
ALTER TABLE horarios
    MODIFY COLUMN fecha DATE NOT NULL;

-- Índice para que el calendario público (filtrar por servicio +
-- sede + fecha) responda rápido incluso con muchos horarios.
ALTER TABLE horarios
    ADD INDEX idx_horarios_fecha (fecha);

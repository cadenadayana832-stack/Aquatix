-- ============================================================
-- AQUATIX - Actualización v5: sistema de aprobación de cupos
-- Ejecuta esto en la pestaña SQL de tu base "aquatix"
-- ============================================================

USE aquatix;

-- Ampliar los estados de solicitudes para incluir aprobado/rechazado
ALTER TABLE solicitudes_evaluativa
    MODIFY COLUMN estado ENUM(
        'pendiente',
        'aprobado',
        'rechazado',
        'contactado',
        'convertido',
        'descartado'
    ) NOT NULL DEFAULT 'pendiente';

-- Guardar quién aprobó/rechazó y cuándo
ALTER TABLE solicitudes_evaluativa
    ADD COLUMN aprobado_por  VARCHAR(100) NULL AFTER estado,
    ADD COLUMN fecha_accion  TIMESTAMP NULL AFTER aprobado_por;

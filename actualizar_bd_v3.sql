-- ============================================================
-- AQUATIX - Actualización v3: pago de la clase evaluativa
-- Ejecuta esto en la pestaña SQL de tu base "aquatix"
-- ============================================================

USE aquatix;

ALTER TABLE solicitudes_evaluativa
    ADD COLUMN metodo_pago  ENUM('instalaciones','transferencia') NULL AFTER estado,
    ADD COLUMN monto_pagado DECIMAL(6,2) NULL AFTER metodo_pago,
    ADD COLUMN fecha_pago   TIMESTAMP NULL AFTER monto_pagado;

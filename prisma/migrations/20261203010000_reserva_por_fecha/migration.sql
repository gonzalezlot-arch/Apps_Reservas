-- Modo de reserva por comercio ("hora" o "dia") y detalles por servicio
ALTER TABLE `Comercio` ADD COLUMN `modo` VARCHAR(10) NOT NULL DEFAULT 'hora';
ALTER TABLE `Servicio` ADD COLUMN `detalles` VARCHAR(1000) NULL;

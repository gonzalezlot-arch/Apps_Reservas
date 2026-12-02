-- Ley 1581 de 2012: autorización de tratamiento de datos, términos para comercios y solicitudes de titulares.

-- AlterTable
ALTER TABLE `Comercio` ADD COLUMN `terminosVersion` VARCHAR(20) NULL,
    ADD COLUMN `terminosFecha` DATETIME(3) NULL,
    ADD COLUMN `terminosUserId` INTEGER NULL;

-- AlterTable
ALTER TABLE `Reserva` ADD COLUMN `autorizacionVersion` VARCHAR(20) NULL,
    ADD COLUMN `autorizacionFecha` DATETIME(3) NULL,
    ADD COLUMN `anonimizada` BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE `SolicitudDatos` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `comercioId` INTEGER NULL,
    `tipo` ENUM('CONSULTA', 'ACTUALIZAR', 'SUPRIMIR', 'REVOCAR', 'RECLAMO') NOT NULL,
    `nombre` VARCHAR(120) NOT NULL,
    `documento` VARCHAR(30) NULL,
    `telefono` VARCHAR(40) NULL,
    `email` VARCHAR(190) NOT NULL,
    `mensaje` VARCHAR(1000) NOT NULL,
    `fecha` CHAR(10) NOT NULL,
    `vence` CHAR(10) NOT NULL,
    `respondida` BOOLEAN NOT NULL DEFAULT false,
    `respondidaAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `SolicitudDatos_comercioId_respondida_idx`(`comercioId`, `respondida`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `SolicitudDatos` ADD CONSTRAINT `SolicitudDatos_comercioId_fkey` FOREIGN KEY (`comercioId`) REFERENCES `Comercio`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

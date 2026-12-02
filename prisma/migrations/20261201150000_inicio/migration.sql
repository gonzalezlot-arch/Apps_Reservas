-- CreateTable
CREATE TABLE `User` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `username` VARCHAR(191) NOT NULL,
    `email` VARCHAR(190) NULL,
    `name` VARCHAR(191) NOT NULL,
    `passwordHash` VARCHAR(191) NOT NULL,
    `debeCambiarClave` BOOLEAN NOT NULL DEFAULT false,
    `rol` ENUM('SUPERADMIN', 'ADMIN') NOT NULL DEFAULT 'ADMIN',
    `activo` BOOLEAN NOT NULL DEFAULT true,
    `comercioId` INTEGER NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `User_username_key`(`username`),
    UNIQUE INDEX `User_email_key`(`email`),
    INDEX `User_comercioId_idx`(`comercioId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Comercio` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `slug` VARCHAR(80) NOT NULL,
    `nombre` VARCHAR(120) NOT NULL,
    `tipo` VARCHAR(30) NOT NULL DEFAULT 'otro',
    `telefono` VARCHAR(40) NULL,
    `whatsapp` VARCHAR(40) NULL,
    `email` VARCHAR(190) NULL,
    `instagram` VARCHAR(80) NULL,
    `direccion` VARCHAR(200) NULL,
    `moneda` VARCHAR(5) NOT NULL DEFAULT '$',
    `intervalo` INTEGER NOT NULL DEFAULT 15,
    `diasMaximo` INTEGER NOT NULL DEFAULT 30,
    `configurado` BOOLEAN NOT NULL DEFAULT false,
    `activo` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `Comercio_slug_key`(`slug`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Horario` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `comercioId` INTEGER NOT NULL,
    `dia` INTEGER NOT NULL,
    `abierto` BOOLEAN NOT NULL DEFAULT false,
    `desde` CHAR(5) NOT NULL DEFAULT '09:00',
    `hasta` CHAR(5) NOT NULL DEFAULT '18:00',

    UNIQUE INDEX `Horario_comercioId_dia_key`(`comercioId`, `dia`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Servicio` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `comercioId` INTEGER NOT NULL,
    `nombre` VARCHAR(120) NOT NULL,
    `duracion` INTEGER NOT NULL,
    `precio` INTEGER NOT NULL DEFAULT 0,
    `color` INTEGER NOT NULL DEFAULT 0,
    `orden` INTEGER NOT NULL DEFAULT 0,
    `activo` BOOLEAN NOT NULL DEFAULT true,

    INDEX `Servicio_comercioId_idx`(`comercioId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Recurso` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `comercioId` INTEGER NOT NULL,
    `nombre` VARCHAR(120) NOT NULL,
    `orden` INTEGER NOT NULL DEFAULT 0,
    `activo` BOOLEAN NOT NULL DEFAULT true,

    INDEX `Recurso_comercioId_idx`(`comercioId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `RecursoServicio` (
    `recursoId` INTEGER NOT NULL,
    `servicioId` INTEGER NOT NULL,

    PRIMARY KEY (`recursoId`, `servicioId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Reserva` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `comercioId` INTEGER NOT NULL,
    `recursoId` INTEGER NOT NULL,
    `servicioId` INTEGER NOT NULL,
    `fecha` CHAR(10) NOT NULL,
    `inicio` INTEGER NOT NULL,
    `duracion` INTEGER NOT NULL,
    `servicioNombre` VARCHAR(120) NOT NULL,
    `recursoNombre` VARCHAR(120) NOT NULL,
    `precio` INTEGER NOT NULL DEFAULT 0,
    `cliente` VARCHAR(120) NOT NULL,
    `telefono` VARCHAR(40) NOT NULL,
    `email` VARCHAR(190) NULL,
    `nota` VARCHAR(300) NULL,
    `estado` ENUM('CONFIRMADA', 'ATENDIDA', 'NO_VINO', 'CANCELADA') NOT NULL DEFAULT 'CONFIRMADA',
    `origen` ENUM('WEB', 'ADMIN') NOT NULL DEFAULT 'WEB',
    `codigo` VARCHAR(32) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `Reserva_codigo_key`(`codigo`),
    INDEX `Reserva_comercioId_fecha_idx`(`comercioId`, `fecha`),
    INDEX `Reserva_recursoId_fecha_idx`(`recursoId`, `fecha`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `User` ADD CONSTRAINT `User_comercioId_fkey` FOREIGN KEY (`comercioId`) REFERENCES `Comercio`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Horario` ADD CONSTRAINT `Horario_comercioId_fkey` FOREIGN KEY (`comercioId`) REFERENCES `Comercio`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Servicio` ADD CONSTRAINT `Servicio_comercioId_fkey` FOREIGN KEY (`comercioId`) REFERENCES `Comercio`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Recurso` ADD CONSTRAINT `Recurso_comercioId_fkey` FOREIGN KEY (`comercioId`) REFERENCES `Comercio`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RecursoServicio` ADD CONSTRAINT `RecursoServicio_recursoId_fkey` FOREIGN KEY (`recursoId`) REFERENCES `Recurso`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RecursoServicio` ADD CONSTRAINT `RecursoServicio_servicioId_fkey` FOREIGN KEY (`servicioId`) REFERENCES `Servicio`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Reserva` ADD CONSTRAINT `Reserva_comercioId_fkey` FOREIGN KEY (`comercioId`) REFERENCES `Comercio`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Reserva` ADD CONSTRAINT `Reserva_recursoId_fkey` FOREIGN KEY (`recursoId`) REFERENCES `Recurso`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Reserva` ADD CONSTRAINT `Reserva_servicioId_fkey` FOREIGN KEY (`servicioId`) REFERENCES `Servicio`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;


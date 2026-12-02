-- Ejecutar una sola vez en el servidor:  sudo mysql < deploy/crear-base-de-datos.sql
-- Antes cambie CLAVE_SEGURA por una contraseña propia y úsela en DATABASE_URL del archivo .env
-- Es una base y un usuario aparte de W Finance: ninguna de las dos apps puede leer la otra.
CREATE DATABASE IF NOT EXISTS reservas CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE USER IF NOT EXISTS 'reservas'@'localhost' IDENTIFIED BY 'CLAVE_SEGURA';
CREATE USER IF NOT EXISTS 'reservas'@'127.0.0.1' IDENTIFIED BY 'CLAVE_SEGURA';
GRANT ALL PRIVILEGES ON reservas.* TO 'reservas'@'localhost';
GRANT ALL PRIVILEGES ON reservas.* TO 'reservas'@'127.0.0.1';
FLUSH PRIVILEGES;

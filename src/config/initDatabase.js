

import mysql from 'mysql2/promise';

const dbName = process.env.DB_NAME || 'slot_booking_system';

// dummy data for app to test 
const dummySlots = [
    { dateOffset: 1, start: '09:00:00', end: '10:00:00', total: 5 },
    { dateOffset: 1, start: '10:00:00', end: '11:00:00', total: 5 },
    { dateOffset: 1, start: '11:00:00', end: '12:00:00', total: 3 },
    { dateOffset: 1, start: '14:00:00', end: '15:00:00', total: 1 },
    { dateOffset: 1, start: '15:00:00', end: '16:00:00', total: 10 },
    { dateOffset: 2, start: '09:00:00', end: '10:00:00', total: 5 },
    { dateOffset: 2, start: '10:00:00', end: '11:00:00', total: 5 },
    { dateOffset: 2, start: '11:00:00', end: '12:00:00', total: 3 },
    { dateOffset: 2, start: '14:00:00', end: '15:00:00', total: 2 },
    { dateOffset: 2, start: '15:00:00', end: '16:00:00', total: 8 },
    { dateOffset: 3, start: '08:00:00', end: '09:00:00', total: 4 },
    { dateOffset: 3, start: '09:00:00', end: '10:00:00', total: 5 },
    { dateOffset: 3, start: '10:00:00', end: '11:00:00', total: 5 },
    { dateOffset: 3, start: '13:00:00', end: '14:00:00', total: 1 },
    { dateOffset: 3, start: '16:00:00', end: '17:00:00', total: 6 },
    { dateOffset: 7, start: '09:00:00', end: '10:00:00', total: 5 },
    { dateOffset: 7, start: '10:00:00', end: '11:00:00', total: 5 },
    { dateOffset: 7, start: '11:00:00', end: '12:00:00', total: 5 },
    { dateOffset: 7, start: '14:00:00', end: '15:00:00', total: 5 },
    { dateOffset: 7, start: '15:00:00', end: '16:00:00', total: 5 },
];

async function createTables(connection) {
    await connection.query(`
        CREATE TABLE IF NOT EXISTS slots (
            id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            date DATE NOT NULL,
            start_time TIME NOT NULL,
            end_time TIME NOT NULL,
            total_capacity INT UNSIGNED NOT NULL DEFAULT 1,
            available_capacity INT UNSIGNED NOT NULL DEFAULT 1,
            is_active BOOLEAN DEFAULT TRUE,
            UNIQUE KEY unique_slot_datetime (date, start_time, end_time),
            INDEX idx_date_active (date, is_active, available_capacity)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await connection.query(`
        CREATE TABLE IF NOT EXISTS bookings (
            id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            slot_id BIGINT UNSIGNED NOT NULL,
            user_id BIGINT UNSIGNED NOT NULL,
            status ENUM('pending', 'confirmed', 'cancelled', 'expired') DEFAULT 'pending',
            booking_token VARCHAR(64) UNIQUE NOT NULL,
            expires_at TIMESTAMP NULL,
            cancelled_at TIMESTAMP NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (slot_id) REFERENCES slots(id) ON DELETE RESTRICT,
            INDEX idx_booking_token (booking_token),
            INDEX idx_user_id (user_id),
            INDEX idx_status_expires (status, expires_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await connection.query(`
        CREATE TABLE IF NOT EXISTS booking_locks (
            id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            slot_id BIGINT UNSIGNED NOT NULL,
            user_id BIGINT UNSIGNED NOT NULL,
            lock_token VARCHAR(64) UNIQUE NOT NULL,
            expires_at TIMESTAMP NOT NULL,
            FOREIGN KEY (slot_id) REFERENCES slots(id) ON DELETE CASCADE,
            UNIQUE KEY unique_slot_lock (slot_id),
            INDEX idx_expires_at (expires_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
}

async function seedSlotsIfEmpty(connection) {
    const [rows] = await connection.query('SELECT COUNT(*) as count FROM slots');
    if (rows[0].count > 0) return;

    for (const slot of dummySlots) {
        await connection.query(
            `INSERT INTO slots (date, start_time, end_time, total_capacity, available_capacity, is_active)
             VALUES (DATE_ADD(CURDATE(), INTERVAL ? DAY), ?, ?, ?, ?, TRUE)
             ON DUPLICATE KEY UPDATE available_capacity = total_capacity, is_active = TRUE`,
            [slot.dateOffset, slot.start, slot.end, slot.total, slot.total]
        );
    }
}


export async function initDatabase() {
    let connection;

    try {
        connection = await mysql.createConnection({
            host: process.env.DB_HOST || 'localhost',
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || '',
        });

        await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
        await connection.query(`USE \`${dbName}\``);

        await createTables(connection);
        await seedSlotsIfEmpty(connection);

        await connection.end();
    } catch (error) {
        if (connection) await connection.end().catch(() => {});
        throw error;
    }
}

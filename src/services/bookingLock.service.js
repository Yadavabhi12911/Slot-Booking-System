import pool from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';
import { logger } from '../utils/logger.js';
import crypto from 'crypto';


function generateLockToken() {
    return crypto.randomBytes(32).toString('hex');
}

export async function acquireBookingLock(slotId, userId, connection) {
    try {
        const lockToken = generateLockToken();
        const expiresAt = new Date(Date.now() + 30 * 1000); 

        
        await connection.execute(
            `INSERT INTO booking_locks (slot_id, user_id, lock_token, expires_at)
            VALUES (?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE
                user_id = VALUES(user_id),
                lock_token = VALUES(lock_token),
                expires_at = VALUES(expires_at)`,
            [slotId, userId, lockToken, expiresAt]
        );

        logger.debug('Booking lock acquired', { slotId, userId, lockToken });
        return lockToken;
    } catch (error) {
       
        if (error.code === 'ER_DUP_ENTRY') {
            logger.warn('Lock acquisition failed - slot already locked', { slotId });
            throw new ApiError(409, 'Slot is currently being booked by another user');
        }
        
        logger.error('Error acquiring booking lock', { slotId, userId, error: error.message });
        throw new ApiError(500, 'Failed to acquire booking lock', [error.message]);
    }
}

export async function releaseBookingLock(slotId, connection) {
    try {
        await connection.execute(
            'DELETE FROM booking_locks WHERE slot_id = ?',
            [slotId]
        );

        logger.debug('Booking lock released', { slotId });
        return true;
    } catch (error) {
        logger.error('Error releasing booking lock', { slotId, error: error.message });
        return false;
    }
}

export async function cleanupExpiredLocks() {
    try {
        const [result] = await pool.execute(
            'DELETE FROM booking_locks WHERE expires_at < NOW()'
        );

        const deletedCount = result.affectedRows;
        if (deletedCount > 0) {
            logger.info('Cleaned up expired locks', { count: deletedCount });
        }

        return deletedCount;
    } catch (error) {
        logger.error('Error cleaning up expired locks', { error: error.message });
        return 0;
    }
}

export async function hasValidLock(slotId) {
    try {
        const [locks] = await pool.execute(
            'SELECT id FROM booking_locks WHERE slot_id = ? AND expires_at > NOW()',
            [slotId]
        );

        return locks.length > 0;
    } catch (error) {
        logger.error('Error checking lock validity', { slotId, error: error.message });
        return false;
    }
}

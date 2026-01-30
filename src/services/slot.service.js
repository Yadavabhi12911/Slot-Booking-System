import pool from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';
import { logger } from '../utils/logger.js';


export async function getAvailableSlots(date) {
    try {
        const [slots] = await pool.execute(
            `SELECT 
                s.id,
                s.date,
                s.start_time,
                s.end_time,
                s.total_capacity,
                s.available_capacity,
                (s.total_capacity - s.available_capacity) as booked_count
            FROM slots s
            WHERE s.date = ?
              AND s.is_active = TRUE
              AND s.available_capacity > 0
              AND (s.date > CURDATE() OR (s.date = CURDATE() AND s.start_time > CURTIME()))
            ORDER BY s.start_time`,
            [date]
        );

        logger.info('Fetched available slots', { date, count: slots.length });
        return slots;
    } catch (error) {
        logger.error('Error fetching available slots', { date, error: error.message });
        throw new ApiError(500, 'Failed to fetch available slots', [error.message]);
    }
}

export async function getSlotById(slotId) {
    try {
        const [slots] = await pool.execute(
            'SELECT * FROM slots WHERE id = ? AND is_active = TRUE',
            [slotId]
        );

        if (slots.length === 0) {
            throw new ApiError(404, 'Slot not found');
        }

        return slots[0];
    } catch (error) {
        if (error instanceof ApiError) throw error;
        logger.error('Error fetching slot', { slotId, error: error.message });
        throw new ApiError(500, 'Failed to fetch slot', [error.message]);
    }
}

export async function lockSlotForUpdate(slotId, connection) {
    try {
        const [slots] = await connection.execute(
            `SELECT id, available_capacity, total_capacity, date, start_time, end_time, is_active
            FROM slots
            WHERE id = ? AND is_active = TRUE
            FOR UPDATE`,
            [slotId]
        );

        if (slots.length === 0) {
            throw new ApiError(404, 'Slot not found or inactive');
        }

        const slot = slots[0];

        // Validate slot is not in the past
        const now = new Date();
        const slotDate = new Date(`${slot.date}T${slot.start_time}`);
        
        if (slotDate <= now) {
            throw new ApiError(400, 'Cannot book slots in the past');
        }

        logger.debug('Slot locked for update', { slotId, available_capacity: slot.available_capacity });
        return slot;
    } catch (error) {
        if (error instanceof ApiError) throw error;
        logger.error('Error locking slot', { slotId, error: error.message });
        throw new ApiError(500, 'Failed to lock slot', [error.message]);
    }
}

export async function decrementSlotCapacity(slotId, connection) {
    try {
        const [result] = await connection.execute(
            `UPDATE slots
            SET available_capacity = available_capacity - 1
            WHERE id = ? AND available_capacity > 0`,
            [slotId]
        );

        if (result.affectedRows === 0) {
            throw new ApiError(409, 'Slot capacity is full');
        }

        logger.debug('Slot capacity decremented', { slotId });
        return true;
    } catch (error) {
        if (error instanceof ApiError) throw error;
        logger.error('Error decrementing slot capacity', { slotId, error: error.message });
        throw new ApiError(500, 'Failed to decrement slot capacity', [error.message]);
    }
}

export async function incrementSlotCapacity(slotId, connection) {
    try {
        await connection.execute(
            `UPDATE slots
            SET available_capacity = available_capacity + 1
            WHERE id = ? AND available_capacity < total_capacity`,
            [slotId]
        );

        logger.debug('Slot capacity incremented', { slotId });
        return true;
    } catch (error) {
        logger.error('Error incrementing slot capacity', { slotId, error: error.message });
        throw new ApiError(500, 'Failed to increment slot capacity', [error.message]);
    }
}

export function isPastSlot(slot) {
    const now = new Date();
    const slotDate = new Date(`${slot.date}T${slot.start_time}`);
    return slotDate <= now;
}

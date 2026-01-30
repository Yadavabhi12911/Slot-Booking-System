import { withTransaction } from '../utils/transaction.js';
import { ApiError } from '../utils/ApiError.js';
import { logger } from '../utils/logger.js';
import * as slotService from './slot.service.js';
import * as lockService from './bookingLock.service.js';
import pool from '../config/database.js';
import crypto from 'crypto';


function generateBookingToken() {
    return crypto.randomBytes(32).toString('hex');
}

export async function createBooking(slotId, userId) {
    return await withTransaction(async (connection) => {
        // Step 1: Lock slot for update 
        const slot = await slotService.lockSlotForUpdate(slotId, connection);

        // Step 2: Validate availability
        if (slot.available_capacity <= 0) {
            throw new ApiError(409, 'Slot is fully booked');
        }

        // Step 3: Acquire booking lock
        await lockService.acquireBookingLock(slotId, userId, connection);

        // Step 4: Decrement slot capacity
        await slotService.decrementSlotCapacity(slotId, connection);

        // Step 5: Create booking record
        const bookingToken = generateBookingToken();
        const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

        const [result] = await connection.execute(
            `INSERT INTO bookings (slot_id, user_id, status, booking_token, expires_at)
            VALUES (?, ?, 'pending', ?, ?)`,
            [slotId, userId, bookingToken, expiresAt]
        );

        const bookingId = result.insertId;

        // Step 6: Fetch complete booking record
        const [bookings] = await connection.execute(
            `SELECT 
                b.id,
                b.booking_token,
                b.status,
                b.expires_at,
                b.created_at,
                s.date,
                s.start_time,
                s.end_time
            FROM bookings b
            INNER JOIN slots s ON b.slot_id = s.id
            WHERE b.id = ?`,
            [bookingId]
        );

        const booking = bookings[0];

        logger.info('Booking created', {
            bookingId,
            slotId,
            userId,
            bookingToken,
            available_capacity_before: slot.available_capacity,
            available_capacity_after: slot.available_capacity - 1
        });

        return booking;
    });
}

export async function confirmBooking(bookingToken, userId) {
    return await withTransaction(async (connection) => {
        // Step 1: Lock booking for update
        const [bookings] = await connection.execute(
            `SELECT id, slot_id, user_id, status, expires_at
            FROM bookings
            WHERE booking_token = ?
            FOR UPDATE`,
            [bookingToken]
        );

        if (bookings.length === 0) {
            throw new ApiError(404, 'Booking not found');
        }

        const booking = bookings[0];

        // Step 2: Validate ownership
        if (booking.user_id !== userId) {
            throw new ApiError(403, 'You do not have permission to confirm this booking');
        }

        // Step 3: Validate status
        if (booking.status !== 'pending') {
            throw new ApiError(409, `Cannot confirm booking with status: ${booking.status}`);
        }

        // Step 4: Validate not expired
        if (booking.expires_at && new Date(booking.expires_at) <= new Date()) {
            throw new ApiError(410, 'Booking has expired');
        }

        // Step 5: Update booking status
        await connection.execute(
            `UPDATE bookings
            SET status = 'confirmed', expires_at = NULL
            WHERE booking_token = ? AND status = 'pending'`,
            [bookingToken]
        );

        // Step 6: Release booking lock
        await lockService.releaseBookingLock(booking.slot_id, connection);


        // Step 7: Fetch updated booking
        const [updatedBookings] = await connection.execute(
            `SELECT 
                b.id,
                b.booking_token,
                b.status,
                b.created_at,
                s.date,
                s.start_time,
                s.end_time
            FROM bookings b
            INNER JOIN slots s ON b.slot_id = s.id
            WHERE b.booking_token = ?`,
            [bookingToken]
        );

        logger.info('Booking confirmed', {
            bookingId: booking.id,
            bookingToken,
            userId
        });

        return updatedBookings[0];
    });
}

export async function cancelBooking(bookingToken, userId) {
    return await withTransaction(async (connection) => {
        // Step 1: Lock booking for update
        const [bookings] = await connection.execute(
            `SELECT id, slot_id, user_id, status
            FROM bookings
            WHERE booking_token = ?
            FOR UPDATE`,
            [bookingToken]
        );

        if (bookings.length === 0) {
            throw new ApiError(404, 'Booking not found');
        }

        const booking = bookings[0];

        // Step 2: Validate ownership
        if (booking.user_id !== userId) {
            throw new ApiError(403, 'You do not have permission to cancel this booking');
        }

        // Step 3: Validate status
        if (!['pending', 'confirmed'].includes(booking.status)) {
            throw new ApiError(409, `Cannot cancel booking with status: ${booking.status}`);
        }

        const oldStatus = booking.status;

        // Step 4: Update booking status
        await connection.execute(
            `UPDATE bookings
            SET status = 'cancelled', cancelled_at = NOW()
            WHERE booking_token = ?`,
            [bookingToken]
        );

        // Step 5: Restore slot capacity
        await slotService.incrementSlotCapacity(booking.slot_id, connection);

        // Step 6: Release booking lock
        await lockService.releaseBookingLock(booking.slot_id, connection);


        // Step 7: Fetch updated booking
        const [updatedBookings] = await connection.execute(
            `SELECT 
                b.id,
                b.booking_token,
                b.status,
                b.cancelled_at,
                b.created_at,
                s.date,
                s.start_time,
                s.end_time
            FROM bookings b
            INNER JOIN slots s ON b.slot_id = s.id
            WHERE b.booking_token = ?`,
            [bookingToken]
        );

        logger.info('Booking cancelled', {
            bookingId: booking.id,
            bookingToken,
            userId,
            oldStatus
        });

        return updatedBookings[0];
    });
}

export async function rescheduleBooking(bookingToken, newSlotId, userId) {
    return await withTransaction(async (connection) => {
        // Step 1: Lock old booking for update
        const [bookings] = await connection.execute(
            `SELECT id, slot_id as old_slot_id, user_id, status
            FROM bookings
            WHERE booking_token = ?
            FOR UPDATE`,
            [bookingToken]
        );

        if (bookings.length === 0) {
            throw new ApiError(404, 'Booking not found');
        }

        const booking = bookings[0];

        // Step 2: Validate ownership
        if (booking.user_id !== userId) {
            throw new ApiError(403, 'You do not have permission to reschedule this booking');
        }

        // Step 3: Validate status
        if (booking.status !== 'confirmed') {
            throw new ApiError(409, `Cannot reschedule booking with status: ${booking.status}. Only confirmed bookings can be rescheduled.`);
        }

        // Step 4: Lock new slot for update
        const newSlot = await slotService.lockSlotForUpdate(newSlotId, connection);

        // Step 5: Validate new slot availability
        if (newSlot.available_capacity <= 0) {
            throw new ApiError(409, 'New slot is fully booked');
        }

        // Step 6: Decrement new slot capacity
        await slotService.decrementSlotCapacity(newSlotId, connection);

        // Step 7: Increment old slot capacity
        await slotService.incrementSlotCapacity(booking.old_slot_id, connection);

        // Step 8: Update booking with new slot
        await connection.execute(
            `UPDATE bookings
            SET slot_id = ?
            WHERE booking_token = ?`,
            [newSlotId, bookingToken]
        );

        // Step 9: Release locks
        await lockService.releaseBookingLock(booking.old_slot_id, connection);
        await lockService.releaseBookingLock(newSlotId, connection);


        // Step 10: Fetch updated booking
        const [updatedBookings] = await connection.execute(
            `SELECT 
                b.id,
                b.booking_token,
                b.status,
                b.created_at,
                s.date,
                s.start_time,
                s.end_time
            FROM bookings b
            INNER JOIN slots s ON b.slot_id = s.id
            WHERE b.booking_token = ?`,
            [bookingToken]
        );

        logger.info('Booking rescheduled', {
            bookingId: booking.id,
            bookingToken,
            userId,
            oldSlotId: booking.old_slot_id,
            newSlotId
        });

        return updatedBookings[0];
    });
}

export async function getUserBookings(userId) {
    try {
        const [bookings] = await pool.execute(
            `SELECT 
                b.id,
                b.booking_token,
                b.status,
                b.created_at,
                b.expires_at,
                b.cancelled_at,
                s.date,
                s.start_time,
                s.end_time,
                s.id as slot_id
            FROM bookings b
            INNER JOIN slots s ON b.slot_id = s.id
            WHERE b.user_id = ?
            ORDER BY s.date DESC, s.start_time DESC`,
            [userId]
        );

        logger.info('Fetched user bookings', { userId, count: bookings.length });
        return bookings;
    } catch (error) {
        logger.error('Error fetching user bookings', { userId, error: error.message });
        throw new ApiError(500, 'Failed to fetch user bookings', [error.message]);
    }
}

export async function expirePendingBookings() {
    return await withTransaction(async (connection) => {
        // Step 1: Get expired bookings
        const [expiredBookings] = await connection.execute(
            `SELECT id, slot_id, user_id, status
            FROM bookings
            WHERE status = 'pending' AND expires_at < NOW()`
        );

        if (expiredBookings.length === 0) {
            return 0;
        }

        // Step 2: Update bookings to expired
        await connection.execute(
            `UPDATE bookings
            SET status = 'expired'
            WHERE status = 'pending' AND expires_at < NOW()`
        );

        // Step 3: Restore slot capacity for each expired booking
        for (const booking of expiredBookings) {
            await slotService.incrementSlotCapacity(booking.slot_id, connection);
            await lockService.releaseBookingLock(booking.slot_id, connection);
            
        }

        logger.info('Expired pending bookings', { count: expiredBookings.length });
        return expiredBookings.length;
    });
}

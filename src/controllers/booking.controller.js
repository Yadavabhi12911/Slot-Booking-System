import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { ApiError } from '../utils/ApiError.js';
import * as slotService from '../services/slot.service.js';
import * as bookingService from '../services/booking.service.js';


export const getAvailableSlots = asyncHandler(async (req, res, next) => {
    const date = req.validatedDate;

    try {
        const slots = await slotService.getAvailableSlots(date);
        return res.status(200).json(
            new ApiResponse(200, { slots, count: slots.length }, 'Available slots fetched successfully')
        );
    } catch (error) {
        return next(new ApiError(500, 'Failed to fetch available slots')); 
    }
});

export const createBooking = asyncHandler(async (req, res, next) => {
    const { validatedSlotId: slotId, validatedUserId: userId } = req;

    try {
        const booking = await bookingService.createBooking(slotId, userId);
        return res.status(201).json(
            new ApiResponse(201, booking, 'Booking created successfully. Please confirm within 15 minutes.')
        );
    } catch (error) {
        return next(new ApiError(500, 'Failed to create booking')); 
    }
});


export const confirmBooking = asyncHandler(async (req, res, next) => {
    const { validatedBookingToken: bookingToken, validatedUserId: userId } = req;

    try {
        const booking = await bookingService.confirmBooking(bookingToken, userId);
        return res.status(200).json(
            new ApiResponse(200, booking, 'Booking confirmed successfully')
        );
    } catch (error) {
        return next(new ApiError(500, 'Failed to confirm booking')); 
    }
});


export const cancelBooking = asyncHandler(async (req, res, next) => {
    const { validatedBookingToken: bookingToken, validatedUserId: userId } = req;

    try {
        const booking = await bookingService.cancelBooking(bookingToken, userId);
        return res.status(200).json(
            new ApiResponse(200, booking, 'Booking cancelled successfully')
        );
    } catch (error) {
        return next(new ApiError(500, 'Failed to cancel booking')); 
    }
});


export const rescheduleBooking = asyncHandler(async (req, res, next) => {
    const {
        validatedBookingToken: bookingToken,
        validatedNewSlotId: newSlotId,
        validatedUserId: userId
    } = req;

    try {
        const booking = await bookingService.rescheduleBooking(bookingToken, newSlotId, userId);
        return res.status(200).json(
            new ApiResponse(200, booking, 'Booking rescheduled successfully')
        );
    } catch (error) {
        return next(new ApiError(500, 'Failed to reschedule booking')); 
    }
});


export const getUserBookings = asyncHandler(async (req, res, next) => {
    const userId = req.validatedUserId;

    try {
        const bookings = await bookingService.getUserBookings(userId);
        return res.status(200).json(
            new ApiResponse(200, { bookings, count: bookings.length }, 'User bookings fetched successfully')
        );
    } catch (error) {
        return next(new ApiError(500, 'Failed to fetch user bookings')); 
    }
});

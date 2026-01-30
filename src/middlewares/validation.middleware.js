import { ApiError } from '../utils/ApiError.js';

export function validateDate(req, res, next) {
    const { date } = req.query || req.body;
    
    if (!date) {
        return next(new ApiError(400, 'Date parameter is required'));
    }

    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(date)) {
        return next(new ApiError(400, 'Invalid date format. Use YYYY-MM-DD'));
    }

    const dateObj = new Date(date);
    if (isNaN(dateObj.getTime())) {
        return next(new ApiError(400, 'Invalid date'));
    }

    req.validatedDate = date;
    next();
}

export function validateSlotId(req, res, next) {
    const slotId = parseInt(req.body.slot_id || req.params.slotId, 10);
    
    if (!slotId || isNaN(slotId) || slotId <= 0) {
        return next(new ApiError(400, 'Valid slot_id is required'));
    }

    req.validatedSlotId = slotId;
    next();
}

export function validateUserId(req, res, next) {
    const userId = parseInt(req.body.user_id || req.params.userId, 10);
    
    if (!userId || isNaN(userId) || userId <= 0) {
        return next(new ApiError(400, 'Valid user_id is required'));
    }

    req.validatedUserId = userId;
    next();
}

export function validateBookingToken(req, res, next) {
    const token = req.params.token || req.body.booking_token;
    
    if (!token || typeof token !== 'string' || token.length < 10) {
        return next(new ApiError(400, 'Valid booking token is required'));
    }

    req.validatedBookingToken = token;
    next();
}

export function validateCreateBooking(req, res, next) {
    const { slot_id, user_id } = req.body;

    if (!slot_id) {
        return next(new ApiError(400, 'slot_id is required'));
    }

    if (!user_id) {
        return next(new ApiError(400, 'user_id is required'));
    }

    const slotId = parseInt(slot_id, 10);
    const userId = parseInt(user_id, 10);

    if (isNaN(slotId) || slotId <= 0) {
        return next(new ApiError(400, 'Valid slot_id is required'));
    }

    if (isNaN(userId) || userId <= 0) {
        return next(new ApiError(400, 'Valid user_id is required'));
    }

    req.validatedSlotId = slotId;
    req.validatedUserId = userId;
    next();
}

export function validateRescheduleBooking(req, res, next) {
    const { new_slot_id, user_id } = req.body;
    const token = req.params.token;

    if (!token) {
        return next(new ApiError(400, 'Booking token is required'));
    }

    if (!new_slot_id) {
        return next(new ApiError(400, 'new_slot_id is required'));
    }

    if (!user_id) {
        return next(new ApiError(400, 'user_id is required'));
    }

    const newSlotId = parseInt(new_slot_id, 10);
    const userId = parseInt(user_id, 10);

    if (isNaN(newSlotId) || newSlotId <= 0) {
        return next(new ApiError(400, 'Valid new_slot_id is required'));
    }

    if (isNaN(userId) || userId <= 0) {
        return next(new ApiError(400, 'Valid user_id is required'));
    }

    req.validatedBookingToken = token;
    req.validatedNewSlotId = newSlotId;
    req.validatedUserId = userId;
    next();
}

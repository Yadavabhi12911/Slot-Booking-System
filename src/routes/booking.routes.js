import express from 'express';
import * as bookingController from '../controllers/booking.controller.js';
import {
    validateDate,
    validateSlotId,
    validateUserId,
    validateBookingToken,
    validateCreateBooking,
    validateRescheduleBooking
} from '../middlewares/validation.middleware.js';

const router = express.Router();


router.get('/slots-available', validateDate, bookingController.getAvailableSlots);


router.post('/bookings', validateCreateBooking, bookingController.createBooking);


router.post(
    '/bookings/:token/confirm',
    validateBookingToken,
    validateUserId,
    bookingController.confirmBooking
);


router.post(
    '/bookings/:token/cancel',
    validateBookingToken,
    validateUserId,
    bookingController.cancelBooking
);


router.post(
    '/bookings/:token/reschedule',
    validateRescheduleBooking,
    bookingController.rescheduleBooking
);


router.get('/bookings/user/:userId', validateUserId, bookingController.getUserBookings);

export default router;

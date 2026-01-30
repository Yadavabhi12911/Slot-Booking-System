import * as bookingService from '../services/booking.service.js';
import * as lockService from '../services/bookingLock.service.js';
import { logger } from '../utils/logger.js';

export async function runCleanup() {
    try {
        logger.info('Starting cleanup job');

        // Expire pending bookings
        const expiredCount = await bookingService.expirePendingBookings();
        if (expiredCount > 0) {
            logger.info(`Expired ${expiredCount} pending bookings`);
        }

        // Cleanup expired locks
        const locksCleaned = await lockService.cleanupExpiredLocks();
        if (locksCleaned > 0) {
            logger.info(`Cleaned up ${locksCleaned} expired locks`);
        }

        logger.info('Cleanup job completed', {
            expiredBookings: expiredCount,
            cleanedLocks: locksCleaned
        });
    } catch (error) {
        logger.error('Error in cleanup job', { error: error.message, stack: error.stack });
    }
}


export function startCleanupScheduler() {
   
    runCleanup();

    setInterval(() => {
        runCleanup();
    }, 60 * 1000); 

    logger.info('Cleanup scheduler started (runs every 1 minute)');
}

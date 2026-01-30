import express from 'express';
import cors from 'cors';
import { errorHandler } from './middlewares/error.middleware.js';
import bookingRoutes from './routes/booking.routes.js';

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));



// Health check endpoint
app.get('/health', (req, res) => {
    res.status(200).json({
        status: 'OK',
        timestamp: new Date().toISOString(),
        service: 'Slot Booking System'
    });
});

// API Routes
app.use('/slots/api/v1', bookingRoutes);

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'Route not found',
        path: req.path
    });
});

// Error handling middleware (must be last)
app.use(errorHandler);

export default app;

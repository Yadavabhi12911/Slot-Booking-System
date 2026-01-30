import app from './app.js';
import dotenv from 'dotenv';
import { initDatabase } from './config/initDatabase.js';
import { startCleanupScheduler } from './jobs/cleanup.job.js';

dotenv.config();

const PORT = process.env.PORT || 3000;

async function start() {
    try {
        await initDatabase();
        startCleanupScheduler();
        app.listen(PORT, () => {
            console.log(` Server is running on port ${PORT}`);
            console.log(` Health check: http://localhost:${PORT}/health`);
            console.log(` API base: http://localhost:${PORT}/slots/api/v1`);
        });
    } catch (error) {
        console.error('Failed to start:', error.message);
        process.exit(1);
    }
}

start();



const logLevels = {
    ERROR: 0,
    WARN: 1,
    INFO: 2,
    DEBUG: 3
};

const currentLogLevel = process.env.LOG_LEVEL || 'INFO';

function log(level, message, metadata = {}) {
    const levelNum = logLevels[level] || 2;
    const currentLevelNum = logLevels[currentLogLevel] || 2;

    if (levelNum <= currentLevelNum) {
        const logEntry = {
            timestamp: new Date().toISOString(),
            level,
            message,
            ...metadata
        };

        if (level === 'ERROR') {
            console.error(JSON.stringify(logEntry));
        } else if (level === 'WARN') {
            console.warn(JSON.stringify(logEntry));
        } else {
            console.log(JSON.stringify(logEntry));
        }
    }
}

export const logger = {
    error: (message, metadata) => log('ERROR', message, metadata),
    warn: (message, metadata) => log('WARN', message, metadata),
    info: (message, metadata) => log('INFO', message, metadata),
    debug: (message, metadata) => log('DEBUG', message, metadata)
};

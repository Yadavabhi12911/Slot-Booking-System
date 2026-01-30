import pool from '../config/database.js';


export async function withTransaction(callback) {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        
        await connection.execute('SET SESSION TRANSACTION ISOLATION LEVEL REPEATABLE READ');
        
        const result = await callback(connection);
        
        await connection.commit();
        return result;
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}

export async function getConnection() {
    return await pool.getConnection();
}

export async function executeQuery(sql, params = []) {
    return await pool.execute(sql, params);
}

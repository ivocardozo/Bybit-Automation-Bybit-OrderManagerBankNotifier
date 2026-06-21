const { Pool } = require('pg');

// Use environment variable or default to the provided string
const connectionString = process.env.DATABASE_URL || 'postgresql://neondb_owner:npg_ScG2Thgy7xCw@ep-winter-sky-a4v848ew-pooler.us-east-1.aws.neon.tech/neondb?sslmode=require';

const poolConfig = {
    connectionString,
};

if (connectionString.includes('sslmode=require') || process.env.NODE_ENV === 'production') {
    poolConfig.ssl = {
        rejectUnauthorized: false
    };
}

const pool = new Pool(poolConfig);

// Initialize database table
const initDB = async () => {
    try {
        console.log('Attempting to initialize database...');
        const client = await pool.connect();
        try {
            await client.query(`
                CREATE TABLE IF NOT EXISTS notifications (
                    id SERIAL PRIMARY KEY,
                    package_name VARCHAR(255),
                    title TEXT,
                    text TEXT,
                    raw_data TEXT,
                    received_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                );
            `);
            console.log('Database initialized: notifications table ready.');
        } finally {
            client.release();
        }
    } catch (err) {
        console.error('CRITICAL: Error initializing database:', err);
        if (err.message) console.error('Error Message:', err.message);
        if (err.stack) console.error('Error Stack:', err.stack);
    }
};

module.exports = { pool, initDB };

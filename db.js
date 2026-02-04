const { Pool } = require('pg');

// Use environment variable or default to the provided string
const connectionString = process.env.DATABASE_URL || 'postgresql://neondb_owner:npg_ScG2Thgy7xCw@ep-winter-sky-a4v848ew-pooler.us-east-1.aws.neon.tech/neondb?sslmode=require';

const pool = new Pool({
    connectionString,
    ssl: {
        rejectUnauthorized: false
    }
});

// Initialize database table
const initDB = async () => {
    try {
        await pool.query(`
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
    } catch (err) {
        console.error('Error initializing database:', err);
        if (err.message) console.error('Error Message:', err.message);
        if (err.stack) console.error('Error Stack:', err.stack);
    }
};

module.exports = { pool, initDB };

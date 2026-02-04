const express = require('express');
const bodyParser = require('body-parser');
const { pool, initDB } = require('./db');

const app = express();
const PORT = 3000;

app.use(bodyParser.json());

// Initialize DB on startup moved to listen callback

// Serve static files from 'public' directory
app.use(express.static('public'));

// API Endpoint to get notifications
app.get('/api/notifications', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM notifications ORDER BY received_at DESC LIMIT 50');
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

// Endpoint to receive notifications
app.post('/webhook/p2p-payment', async (req, res) => {
    const { token } = req.headers;
    const { monto, emisor, rawText, packageName, title, text } = req.body;

    console.log('--- Notificación Recibida ---');
    console.log(`Monto: ${monto}`);
    console.log(`Emisor: ${emisor}`);
    console.log(`Raw: ${rawText}`);

    try {
        // Save to Database
        // If packageName is missing, use 'emisor' as details suggest it contains the package name (e.g., com.mooveit.bcpb)
        const queryText = 'INSERT INTO notifications(package_name, title, text, raw_data) VALUES($1, $2, $3, $4) RETURNING *';
        const values = [
            packageName || emisor || 'unknown',
            title || 'No Title',
            text || `Monto: ${monto}, Emisor: ${emisor}`,
            JSON.stringify(req.body)
        ];

        const result = await pool.query(queryText, values);
        console.log('Saved to DB:', result.rows[0].id);

        res.status(200).send({ status: 'ok', id: result.rows[0].id });
    } catch (err) {
        console.error('Error saving to DB:', err);
        // Still return 200 to the phone so it doesn't retry indefinitely for a server error
        res.status(200).send({ status: 'error', message: 'saved locally only' });
    }
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`Test locally via: http://localhost:${PORT}/webhook/p2p-payment`);
    // Initialize DB on startup
    initDB();
});

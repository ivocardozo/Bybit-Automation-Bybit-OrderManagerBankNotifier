const express = require('express');
const bodyParser = require('body-parser');
const axios = require('axios');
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
    console.log(`Package: ${packageName}`);
    console.log(`Raw: ${rawText}`);

    // 🔹 Normalize source (package/emisor)
    const source = (packageName || emisor || '').trim();

    // 🔹 Normalize text fields (case-insensitive matching)
    const montoText = (monto || '').toLowerCase();
    const titleText = (title || '').toLowerCase();
    const raw = (rawText || '').toLowerCase();

    // 🔹 Keywords that indicate a NEW P2P ORDER
    const ORDER_CREATED_KEYWORDS = [
        'p2p order creation',
        'tienes una nueva orden p2p'
    ];

    const isBybit = source === 'com.bybit.app';

    const isOrderCreated = ORDER_CREATED_KEYWORDS.some(keyword =>
        montoText.includes(keyword) ||
        titleText.includes(keyword) ||
        raw.includes(keyword)
    );

    // 🔥 Trigger automation ONLY for Bybit P2P order creation
    if (isBybit && isOrderCreated) {
        console.log('!!! Bybit P2P Order Creation Detected !!!');
        try {
            await axios.post('http://18.231.192.250:80/webhook/order-created', {});
            console.log('External webhook called successfully');
        } catch (error) {
            console.error('Error calling external webhook:', error.message);
        }
    }

    // 📝 Always save notification (all events)
    try {
        const queryText = `
            INSERT INTO notifications(package_name, title, text, raw_data)
            VALUES($1, $2, $3, $4)
            RETURNING *
        `;

        const values = [
            source || 'unknown',
            title || 'No Title',
            text || `Monto: ${monto}, Emisor: ${emisor}`,
            JSON.stringify(req.body)
        ];

        const result = await pool.query(queryText, values);
        console.log('Saved to DB:', result.rows[0].id);

        res.status(200).send({ status: 'ok', id: result.rows[0].id });
    } catch (err) {
        console.error('Error saving to DB:', err);
        // Still return 200 so the phone does not retry endlessly
        res.status(200).send({ status: 'error', message: 'saved locally only' });
    }
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`Test locally via: http://localhost:${PORT}/webhook/p2p-payment`);
    // Initialize DB on startup
    initDB();
});

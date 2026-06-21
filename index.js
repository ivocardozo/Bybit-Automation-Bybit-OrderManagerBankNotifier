const express = require('express');
require('dotenv').config();
const bodyParser = require('body-parser');
const axios = require('axios');
const { pool, initDB } = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(bodyParser.json());
app.use(express.static('public'));

// API Endpoint to get notifications
app.get('/api/notifications', async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT * FROM notifications ORDER BY received_at DESC LIMIT 50'
        );
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

// --- helpers ---
function normalize(s) {
    return (s || '').toString().trim().toLowerCase();
}

function isBybitSource(reqBody) {
    const source = normalize(reqBody.packageName || reqBody.emisor);
    return source === 'com.bybit.app';
}

function matchesAnyKeyword(fields, keywords) {
    return keywords.some((kw) => fields.some((f) => f.includes(kw)));
}

// Endpoint to receive notifications
app.post('/webhook/p2p-payment-2', async (req, res) => {
    const { monto, emisor, rawText, packageName, title, text } = req.body;

    console.log('--- Notificación Recibida ---');
    console.log(`Monto: ${monto}`);
    console.log(`Emisor: ${emisor}`);
    console.log(`Package: ${packageName}`);
    console.log(`Raw: ${rawText}`);

    // Normalize fields for matching
    const source = (packageName || emisor || '').trim();
    const isBybit = isBybitSource(req.body);

    const montoText = normalize(monto);
    const titleText = normalize(title);
    const raw = normalize(rawText);
    const fieldsToSearch = [montoText, titleText, raw];

    // Keywords
    const ORDER_CREATED_KEYWORDS = [
        'p2p order creation',
        'tienes una nueva orden p2p',
    ];

    const ORDER_PAID_KEYWORDS = [
        'p2p orders', // comes in "monto": "P2P Orders"
        'el comprador ha pagado', // comes in rawText
        'libera las monedas', // comes in rawText
        'buyer has paid', // optional, just in case
        'release the coins', // optional
    ];

    const isOrderCreated = isBybit && matchesAnyKeyword(fieldsToSearch, ORDER_CREATED_KEYWORDS);

    // Paid should be a bit stricter to avoid matching generic "P2P Orders" alone:
    const hasPaidPhrase = raw.includes('el comprador ha pagado') || raw.includes('buyer has paid');
    const isOrderPaid = isBybit && matchesAnyKeyword(fieldsToSearch, ORDER_PAID_KEYWORDS) && hasPaidPhrase;

    // Trigger automations
    try {
        if (isOrderCreated) {
            console.log('!!! Bybit P2P Order Creation Detected !!!');
            await axios.post(`${process.env.EXTERNAL_WEBHOOK_URL}/webhook/order-created`, {});
            console.log('External webhook /webhook/order-created called successfully');
        }

        if (isOrderPaid) {
            console.log('$$$ Bybit P2P Order Paid Detected $$$');
            await axios.post(`${process.env.EXTERNAL_WEBHOOK_URL}/webhook/order-paid`, {});
            console.log('External webhook /webhook/order-paid called successfully');
        }
    } catch (error) {
        console.error('Error calling external webhook:', error.message);
        // keep going; we still save notification + respond 200
    }

    // Always save notification (all events)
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
            JSON.stringify(req.body),
        ];

        const result = await pool.query(queryText, values);
        console.log('Saved to DB:', result.rows[0].id);

        // Always 200 to avoid phone retries
        res.status(200).send({
            status: 'ok',
            id: result.rows[0].id,
            detected: {
                orderCreated: isOrderCreated,
                orderPaid: isOrderPaid,
            },
        });
    } catch (err) {
        console.error('Error saving to DB:', err);
        res.status(200).send({ status: 'error', message: 'saved locally only' });
    }
});

app.post('/webhook/p2p-payment', async (req, res) => {
  const { monto, emisor, rawText, packageName, title, text } = req.body;

  console.log('--- Notificación Recibida ---');
  console.log(`Monto: ${monto}`);
  console.log(`Emisor: ${emisor}`);
  console.log(`Package: ${packageName}`);
  console.log(`Raw: ${rawText}`);

  return res.status(200).json({
    ok: true,
    message: 'Notification received',
  });
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`Test locally via: http://localhost:${PORT}/webhook/p2p-payment`);
    initDB();
});

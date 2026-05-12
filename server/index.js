const express = require('express');
const cors = require('cors');
const db = require('../database/db');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// API Endpoints

// Get all items
app.get('/api/items', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM items');
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get all users
app.get('/api/users', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT id, role, name, email FROM users');
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Create a request
app.post('/api/requests', async (req, res) => {
    const { user_id, item_id, quantity } = req.body;
    try {
        const [result] = await db.query(
            'INSERT INTO requests (user_id, item_id, quantity) VALUES (?, ?, ?)',
            [user_id, item_id, quantity]
        );
        res.status(201).json({ id: result.insertId, message: 'Request created' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Root route
app.get('/', (req, res) => {
    res.send('Student Inventory System API is running...');
});

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});

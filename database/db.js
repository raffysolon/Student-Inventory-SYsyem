const mysql = require('mysql2/promise');

// Database configuration
const dbConfig = {
    host: 'localhost',
    user: 'root',      // Replace with your MySQL username
    password: '',      // Replace with your MySQL password
    database: 'student_inventory'
};

// Create a connection pool
const pool = mysql.createPool(dbConfig);

module.exports = pool;

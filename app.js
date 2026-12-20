
require('dotenv').config({ quiet: true });

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const logger = require('./middleware/logger');
const cekApiKey = require('./middleware/cekApiKey');

const employeeRoutes = require('./routes/employeeRoutes');

const {
    notFoundHandler,
    errorHandler
} = require('./middleware/errorHandler');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors({
    origin: process.env.CORS_ORIGIN || '*'
}));

app.use(express.json());
app.use(logger);

// Endpoint utama
app.get('/', (req, res) => {
    res.send('RESTful API Kepegawaian berjalan!');
});

// Endpoint karyawan menggunakan API Key
app.use('/employees', cekApiKey, employeeRoutes);

// Penanganan endpoint tidak ditemukan
app.use(notFoundHandler);

// Penanganan error
app.use(errorHandler);

// Koneksi database dan menjalankan server
mongoose.connect(process.env.DB_URI).then(() => {
    console.log('MongoDB berhasil terhubung');

    app.listen(PORT, () => {
        console.log(
            'Server berjalan di http://localhost:' + PORT
        );
    });
})
.catch(error => {
    console.error('Koneksi MongoDB gagal:', error.message);
    process.exit(1);
});

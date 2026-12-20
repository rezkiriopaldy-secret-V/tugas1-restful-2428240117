
const mongoose = require('mongoose');

const kontakSchema = new mongoose.Schema(
    {
        email: {
            type: String,
            trim: true,
            lowercase: true,
            default: ''
        },
        telepon: {
            type: String,
            trim: true,
            default: ''
        }
    },
    {
        _id: false
    }
);

const employeeSchema = new mongoose.Schema(
    {
        nip: {
            type: String,
            required: true,
            unique: true,
            trim: true
        },
        nama: {
            type: String,
            required: true,
            trim: true
        },
        jabatan: {
            type: String,
            required: true,
            trim: true
        },
        departemen: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Department',
            required: true
        },
        gaji: {
            type: Number,
            default: 0,
            min: 0
        },
        kontak: {
            type: kontakSchema,
            default: () => ({})
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model('Employee', employeeSchema);


const mongoose = require('mongoose');

const departmentSchema = new mongoose.Schema(
    {
        kode: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            uppercase: true
        },
        nama: {
            type: String,
            required: true,
            trim: true
        },
        lokasi: {
            type: String,
            trim: true,
            default: ''
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model('Department', departmentSchema);

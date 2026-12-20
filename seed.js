
require('dotenv').config({ quiet: true });

const mongoose = require('mongoose');
const Employee = require('./models/employeeModel');
const Department = require('./models/departmentModel');

async function main() {
    await mongoose.connect(process.env.DB_URI);

    console.log('MongoDB berhasil terhubung');

    const departments = [
        {
            kode: 'KEU',
            nama: 'Keuangan',
            lokasi: 'Palembang'
        },
        {
            kode: 'HRD',
            nama: 'HRD',
            lokasi: 'Palembang'
        },
        {
            kode: 'IT',
            nama: 'IT',
            lokasi: 'Palembang'
        }
    ];

    // Membuat atau memperbarui data departemen
    for (const department of departments) {
        await Department.updateOne(
            { kode: department.kode },
            { $set: department },
            { upsert: true }
        );
    }

    const savedDepartments = await Department.find();

    const departmentMap = {};

    savedDepartments.forEach(department => {
        departmentMap[department.kode] = department._id;
    });

    const employees = [
        {
            nip: 'EMP-0045',
            nama: 'Agus Pratama',
            jabatan: 'Staf Akuntansi',
            departemen: departmentMap.KEU,
            gaji: 6500000,
            kontak: {
                email: 'agus@example.com',
                telepon: '081234567890'
            }
        },
        {
            nip: 'EMP-0046',
            nama: 'Siti Rahma',
            jabatan: 'HR Officer',
            departemen: departmentMap.HRD,
            gaji: 7000000,
            kontak: {
                email: 'siti@example.com',
                telepon: '081234567891'
            }
        },
        {
            nip: 'EMP-0047',
            nama: 'Budi Santoso',
            jabatan: 'Software Developer',
            departemen: departmentMap.IT,
            gaji: 8500000,
            kontak: {
                email: 'budi@example.com',
                telepon: '081234567892'
            }
        },
        {
            nip: 'EMP-0048',
            nama: 'Dewi Anggraini',
            jabatan: 'Finance Officer',
            departemen: departmentMap.KEU,
            gaji: 7500000,
            kontak: {
                email: 'dewi@example.com',
                telepon: '081234567893'
            }
        },
        {
            nip: 'EMP-0049',
            nama: 'Rizky Ramadhan',
            jabatan: 'IT Support',
            departemen: departmentMap.IT,
            gaji: 6000000,
            kontak: {
                email: 'rizky@example.com',
                telepon: '081234567894'
            }
        }
    ];

    // Membuat atau memperbarui data berdasarkan NIP
    for (const employee of employees) {
        await Employee.updateOne(
            { nip: employee.nip },
            { $set: employee },
            { upsert: true, runValidators: true }
        );
    }

    const totalDepartments = await Department.countDocuments();
    const totalEmployees = await Employee.countDocuments();

    console.log(`Seed selesai:
${totalDepartments} departemen
${totalEmployees} karyawan`);

    await mongoose.disconnect();
}

main().catch(async error => {
    console.error('Seed gagal:', error.message);
    await mongoose.disconnect();
    process.exit(1);
});

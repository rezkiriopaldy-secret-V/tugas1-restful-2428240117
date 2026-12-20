
const mongoose = require('mongoose');
const Employee = require('../models/employeeModel');
const Department = require('../models/departmentModel');

// Mengubah dokumen MongoDB menjadi format response API
function formatEmployee(employee) {
    const data = employee.toObject
        ? employee.toObject()
        : employee;

    return {
        id: data._id,
        nip: data.nip,
        nama: data.nama,
        jabatan: data.jabatan,
        departemen: data.departemen?.nama || null,
        gaji: data.gaji,
        ...(data.kontak ? { kontak: data.kontak } : {})
    };
}

// GET /employees
// Filtering, pagination, sorting, projection
async function getEmployees(req, res, next) {
    try {
        const {
            departemen,
            page = 1,
            limit = 10,
            sortBy = 'nama',
            order = 'asc',
            fields
        } = req.query;

        const pageNumber = Number(page);
        const limitNumber = Number(limit);

        if (
            !Number.isInteger(pageNumber) ||
            pageNumber < 1 ||
            !Number.isInteger(limitNumber) ||
            limitNumber < 1 ||
            limitNumber > 100
        ) {
            return res.status(400).json({
                status: 'error',
                message: 'Parameter page atau limit tidak valid',
                data: null
            });
        }

        const allowedSort = [
            'nip', 'nama', 'jabatan', 'gaji', 'createdAt'
        ];

        const allowedFields = [
            'nip', 'nama', 'jabatan',
            'departemen', 'gaji', 'kontak'
        ];

        if (!allowedSort.includes(sortBy)) {
            return res.status(400).json({
                status: 'error',
                message: 'Field sorting tidak diizinkan',
                data: null
            });
        }

        if (!['asc', 'desc'].includes(order.toLowerCase())) {
            return res.status(400).json({
                status: 'error',
                message: 'Order harus asc atau desc',
                data: null
            });
        }

        const filter = {};

        // Filter berdasarkan nama departemen atau ObjectId
        if (departemen) {
            let department;

            if (mongoose.Types.ObjectId.isValid(departemen)) {
                department = await Department.findById(departemen);
            }

            if (!department) {
                department = await Department.findOne({
                    nama: {
                        $regex: `^${departemen.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`,
                        $options: 'i'
                    }
                });
            }

            if (!department) {
                return res.status(200).json({
                    status: 'success',
                    message: 'Data karyawan ditemukan',
                    data: [],
                    pagination: {
                        page: pageNumber,
                        limit: limitNumber,
                        totalData: 0,
                        totalPages: 0
                    }
                });
            }

            filter.departemen = department._id;
        }

        // Projection
        let projection;

        if (fields) {
            const requestedFields = fields.split(',').map(field => field.trim());

            if (
                requestedFields.length === 0 ||
                requestedFields.some(field => !allowedFields.includes(field))
            ) {
                return res.status(400).json({
                    status: 'error',
                    message: 'Field projection tidak valid',
                    data: null
                });
            }

            projection = [...new Set([...requestedFields, 'departemen'])].join(' ');
        }

        const totalData = await Employee.countDocuments(filter);

        const employees = await Employee.find(filter)
            .select(projection || '')
            .populate('departemen', 'nama kode lokasi')
            .sort({ [sortBy]: order.toLowerCase() === 'asc' ? 1 : -1 })
            .skip((pageNumber - 1) * limitNumber)
            .limit(limitNumber)
            .lean();

        const data = employees.map(employee => {
            const formatted = formatEmployee(employee);

            if (fields) {
                const requestedFields = fields.split(',').map(f => f.trim());

                return Object.fromEntries(
                    Object.entries(formatted).filter(([key]) =>
                        key === 'id' || requestedFields.includes(key)
                    )
                );
            }

            return formatted;
        });

        res.status(200).json({
            status: 'success',
            message: 'Data karyawan berhasil ditemukan',
            data,
            pagination: {
                page: pageNumber,
                limit: limitNumber,
                totalData,
                totalPages: Math.ceil(totalData / limitNumber)
            }
        });
    } catch (error) {
        next(error);
    }
}

// GET /employees/:id
async function getEmployeeById(req, res, next) {
    try {
        const employee = await Employee.findById(req.params.id)
            .populate('departemen', 'nama kode lokasi');

        if (!employee) {
            return res.status(404).json({
                status: 'error',
                message: `Data dengan id ${req.params.id} tidak ditemukan`,
                data: null
            });
        }

        res.status(200).json(formatEmployee(employee));
    } catch (error) {
        next(error);
    }
}

// POST /employees
async function createEmployee(req, res, next) {
    try {
        const { nip, nama, jabatan, departemen, gaji, kontak } = req.body;

        if (!nip || !nama || !jabatan || !departemen) {
            return res.status(400).json({
                status: 'error',
                message: 'nip, nama, jabatan, dan departemen wajib diisi',
                data: null
            });
        }

        const department = await findDepartment(departemen);

        if (!department) {
            return res.status(400).json({
                status: 'error',
                message: 'Departemen tidak ditemukan',
                data: null
            });
        }

        const employee = await Employee.create({
            nip,
            nama,
            jabatan,
            departemen: department._id,
            gaji: gaji ?? 0,
            kontak
        });

        await employee.populate('departemen', 'nama kode lokasi');

        res.status(201).json({
            status: 'success',
            message: 'Data karyawan berhasil ditambahkan',
            data: formatEmployee(employee)
        });
    } catch (error) {
        next(error);
    }
}

// PUT /employees/:id
async function updateEmployee(req, res, next) {
    try {
        const { nip, nama, jabatan, departemen, gaji, kontak } = req.body;

        if (!nip || !nama || !jabatan || !departemen) {
            return res.status(400).json({
                status: 'error',
                message: 'nip, nama, jabatan, dan departemen wajib diisi',
                data: null
            });
        }

        const department = await findDepartment(departemen);

        if (!department) {
            return res.status(400).json({
                status: 'error',
                message: 'Departemen tidak ditemukan',
                data: null
            });
        }

        const employee = await Employee.findByIdAndUpdate(
            req.params.id,
            {
                nip,
                nama,
                jabatan,
                departemen: department._id,
                gaji: gaji ?? 0,
                kontak
            },
            {
                new: true,
                runValidators: true
            }
        ).populate('departemen', 'nama kode lokasi');

        if (!employee) {
            return res.status(404).json({
                status: 'error',
                message: `Data dengan id ${req.params.id} tidak ditemukan`,
                data: null
            });
        }

        res.status(200).json({
            status: 'success',
            message: 'Data karyawan berhasil diperbarui',
            data: formatEmployee(employee)
        });
    } catch (error) {
        next(error);
    }
}

// DELETE /employees/:id
async function deleteEmployee(req, res, next) {
    try {
        const employee = await Employee.findByIdAndDelete(req.params.id);

        if (!employee) {
            return res.status(404).json({
                status: 'error',
                message: `Data dengan id ${req.params.id} tidak ditemukan`,
                data: null
            });
        }

        res.status(200).json({
            status: 'success',
            message: 'Data karyawan berhasil dihapus',
            data: null
        });
    } catch (error) {
        next(error);
    }
}

// Mencari departemen berdasarkan nama, kode, atau ObjectId
async function findDepartment(value) {
    if (mongoose.Types.ObjectId.isValid(value)) {
        const department = await Department.findById(value);

        if (department) return department;
    }

    return Department.findOne({
        $or: [
            { nama: { $regex: `^${value}$`, $options: 'i' } },
            { kode: { $regex: `^${value}$`, $options: 'i' } }
        ]
    });
}

module.exports = {
    getEmployees,
    getEmployeeById,
    createEmployee,
    updateEmployee,
    deleteEmployee
};

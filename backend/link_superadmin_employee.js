
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from './models/User.js';
import Employee from './models/Employee.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '.env') });

const linkSuperAdminEmployee = async () => {
    try {
        console.log('Connecting to MongoDB...');
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('MongoDB Connected');

        const superAdminEmail = 'super@payroll.com';
        const user = await User.findOne({ email: superAdminEmail });

        if (!user) {
            throw new Error('Super Admin user not found. Run seedSuperAdmin.js first.');
        }

        const existingEmployee = await Employee.findOne({ user: user._id });
        if (existingEmployee) {
            console.log('Super Admin already has an Employee profile:', existingEmployee.employeeId);
            process.exit();
        }

        console.log('Creating Employee profile for Super Admin...');
        const employee = await Employee.create({
            employeeId: 'SA001',
            firstName: 'Super',
            lastName: 'Admin',
            email: superAdminEmail,
            phone: '9999999999',
            dateOfBirth: new Date('1990-01-01'),
            gender: 'Male',
            department: 'HR', // Temporary department
            designation: 'Super Admin',
            joiningDate: new Date(),
            employmentType: 'Full-Time',
            workLocation: 'Office',
            basicSalary: 100000,
            user: user._id,
            status: 'Active',
            college: 'Other', // Add default required fields
            documents: []
        });

        console.log(`Employee profile created successfully for Super Admin: ${employee.employeeId}`);
        process.exit();
    } catch (error) {
        console.error(`Error: ${error.message}`);
        if (error.code === 11000) {
            console.log("Duplicate key error - Profile likely exists or ID clash. Ignoring.");
            process.exit();
        }
        process.exit(1);
    }
};

linkSuperAdminEmployee();

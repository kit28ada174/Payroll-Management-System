
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from './models/User.js';
import Employee from './models/Employee.js';
import SalaryStructure from './models/SalaryStructure.js';
import LeaveBalance from './models/LeaveBalance.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '.env') });

const fixSuperAdminData = async () => {
    try {
        console.log('Connecting to MongoDB...');
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('MongoDB Connected');

        // 1. Find SuperAdmin Employee
        const superAdminEmail = 'super@payroll.com';
        const user = await User.findOne({ email: superAdminEmail });

        if (!user) {
            throw new Error('Super Admin user not found');
        }

        const employee = await Employee.findOne({ user: user._id });
        if (!employee) {
            throw new Error('Super Admin Employee profile not found. Run link_superadmin_employee.js first.');
        }

        console.log(`Found Employee: ${employee.firstName} ${employee.lastName} (${employee.employeeId})`);

        // 2. Create Salary Structure
        const existingSalary = await SalaryStructure.findOne({ employee: employee._id, isActive: true });
        if (existingSalary) {
            console.log('Salary Structure already exists.');
        } else {
            console.log('Creating Salary Structure...');
            await SalaryStructure.create({
                employee: employee._id,
                basicSalary: 50000,
                hra: 20000,
                allowances: 10000,
                bonus: 5000,
                providentFund: 3600, // 12% of basic (capped)
                professionalTax: 200,
                incomeTax: 5000,
                otherDeductions: 1000,
                grossSalary: 85000, // Basic + HRA + Allowances + Bonus
                totalDeductions: 9800, // PF + PT + IT + Other
                netSalary: 75200,
                isActive: true,
                effectiveDate: new Date()
            });
            console.log('Salary Structure created successfully.');
        }

        // 3. Create Leave Balance
        const currentYear = new Date().getFullYear();
        const existingLeave = await LeaveBalance.findOne({ employee: employee._id, year: currentYear });
        if (existingLeave) {
            console.log('Leave Balance already exists.');
        } else {
            console.log('Creating Leave Balance...');
            await LeaveBalance.create({
                employee: employee._id,
                year: currentYear
            });
            console.log('Leave Balance initialized with defaults.');
        }

        process.exit();
    } catch (error) {
        console.error(`Error: ${error.message}`);
        process.exit(1);
    }
};

fixSuperAdminData();


import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Loan from './models/Loan.js';
import Employee from './models/Employee.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '.env') });

const createDummyLoan = async () => {
    try {
        console.log('Connecting to MongoDB...');
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('MongoDB Connected');

        // Find an employee to assign the loan to
        const employee = await Employee.findOne();
        if (!employee) {
            console.error('No employees found. Please create an employee first.');
            process.exit(1);
        }

        console.log(`Found Employee: ${employee.firstName} ${employee.lastName} (${employee.employeeId})`);

        // Create a Pending Loan
        const loan = await Loan.create({
            employee: employee._id,
            loanType: 'Personal',
            principalAmount: 50000,
            interestRate: 10,
            tenure: 12, // 12 months
            reason: 'Home Renovation',
            status: 'Pending',
            verificationStatus: 'Pending',
            emiAmount: 4396, // Approx for 50k @ 10% for 12 months
            totalAmount: 52750,
            outstandingAmount: 52750
        });

        console.log(`Dummy Loan Created Successfully! ID: ${loan._id}`);
        console.log('Status: Pending');

        process.exit();
    } catch (error) {
        console.error(`Error: ${error.message}`);
        process.exit(1);
    }
};

createDummyLoan();

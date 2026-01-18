import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Employee from './models/Employee.js';
import SalaryStructure from './models/SalaryStructure.js';

dotenv.config();

const checkRecentSalary = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('Connected to MongoDB');

        // Find the most recent employee
        const employee = await Employee.findOne().sort({ createdAt: -1 });

        if (!employee) {
            console.log('No employees found.');
            return;
        }

        console.log(`\nMost recent employee: ${employee.firstName} ${employee.lastName} (${employee.employeeId})`);
        console.log(`Created at: ${employee.createdAt}`);

        // Check for Salary Structure
        const salary = await SalaryStructure.findOne({ employee: employee._id });

        if (salary) {
            console.log('\n✅ Salary Structure FOUND:');
            console.log(`- Basic: ${salary.basicSalary}`);
            console.log(`- Net (Virtual): ${salary.netSalary}`);
            console.log(`- Active: ${salary.isActive}`);
        } else {
            console.log('\n❌ Salary Structure NOT FOUND!');
            console.log('This indicates the registration hook did not create the salary structure.');
        }

    } catch (error) {
        console.error('Error:', error);
    } finally {
        await mongoose.disconnect();
    }
};

checkRecentSalary();

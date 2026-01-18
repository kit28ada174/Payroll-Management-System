import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from './models/User.js';
import Employee from './models/Employee.js';
import SalaryStructure from './models/SalaryStructure.js';
import Payroll from './models/Payroll.js';
import AuditLog from './models/AuditLog.js';
import { generateEmployeePayroll } from './services/payrollService.js';

dotenv.config();

// Sample data
const users = [
    { email: 'super@payroll.com', password: 'Super@123', role: 'SuperAdmin' },
    { email: 'admin@payroll.com', password: 'Admin@123', role: 'Admin' },
    { email: 'hr@payroll.com', password: 'HR@123', role: 'HR' },
    { email: 'john.doe@payroll.com', password: 'Employee@123', role: 'Employee' },
    { email: 'jane.smith@payroll.com', password: 'Employee@123', role: 'Employee' },
    { email: 'mike.johnson@payroll.com', password: 'Employee@123', role: 'Employee' },
    { email: 'sarah.williams@payroll.com', password: 'Employee@123', role: 'Employee' },
    { email: 'david.brown@payroll.com', password: 'Employee@123', role: 'Employee' },
    { email: 'emily.davis@payroll.com', password: 'Employee@123', role: 'Employee' },
    { email: 'robert.miller@payroll.com', password: 'Employee@123', role: 'Employee' },
    { email: 'lisa.wilson@payroll.com', password: 'Employee@123', role: 'Employee' },
    { email: 'james.moore@payroll.com', password: 'Employee@123', role: 'Employee' },
    { email: 'maria.taylor@payroll.com', password: 'Employee@123', role: 'Employee' }
];

const employeesData = [
    {
        firstName: 'John', lastName: 'Doe', phone: '+91-9876543210',
        dateOfBirth: new Date('1990-05-15'), gender: 'Male',
        department: 'Engineering', designation: 'Senior Software Engineer',
        joiningDate: new Date('2020-01-15'),
        address: { street: '123 MG Road', city: 'Bangalore', state: 'Karnataka', zipCode: '560001' },
        bankDetails: { accountNumber: '1234567890', bankName: 'HDFC Bank', ifscCode: 'HDFC0001234', accountHolderName: 'John Doe' }
    },
    {
        firstName: 'Jane', lastName: 'Smith', phone: '+91-9876543211',
        dateOfBirth: new Date('1992-08-22'), gender: 'Female',
        department: 'HR', designation: 'HR Manager',
        joiningDate: new Date('2019-06-10'),
        address: { street: '456 Park Street', city: 'Mumbai', state: 'Maharashtra', zipCode: '400001' },
        bankDetails: { accountNumber: '2345678901', bankName: 'ICICI Bank', ifscCode: 'ICIC0002345', accountHolderName: 'Jane Smith' }
    },
    {
        firstName: 'Mike', lastName: 'Johnson', phone: '+91-9876543212',
        dateOfBirth: new Date('1988-03-10'), gender: 'Male',
        department: 'Finance', designation: 'Financial Analyst',
        joiningDate: new Date('2021-02-20'),
        address: { street: '789 Brigade Road', city: 'Bangalore', state: 'Karnataka', zipCode: '560002' },
        bankDetails: { accountNumber: '3456789012', bankName: 'SBI', ifscCode: 'SBIN0003456', accountHolderName: 'Mike Johnson' }
    },
    {
        firstName: 'Sarah', lastName: 'Williams', phone: '+91-9876543213',
        dateOfBirth: new Date('1995-11-30'), gender: 'Female',
        department: 'Marketing', designation: 'Marketing Executive',
        joiningDate: new Date('2022-03-15'),
        address: { street: '321 Linking Road', city: 'Mumbai', state: 'Maharashtra', zipCode: '400002' },
        bankDetails: { accountNumber: '4567890123', bankName: 'Axis Bank', ifscCode: 'UTIB0004567', accountHolderName: 'Sarah Williams' }
    },
    {
        firstName: 'David', lastName: 'Brown', phone: '+91-9876543214',
        dateOfBirth: new Date('1991-07-18'), gender: 'Male',
        department: 'Engineering', designation: 'Software Engineer',
        joiningDate: new Date('2021-09-01'),
        address: { street: '654 Residency Road', city: 'Bangalore', state: 'Karnataka', zipCode: '560003' },
        bankDetails: { accountNumber: '5678901234', bankName: 'HDFC Bank', ifscCode: 'HDFC0005678', accountHolderName: 'David Brown' }
    },
    {
        firstName: 'Emily', lastName: 'Davis', phone: '+91-9876543215',
        dateOfBirth: new Date('1993-04-25'), gender: 'Female',
        department: 'Sales', designation: 'Sales Manager',
        joiningDate: new Date('2020-11-10'),
        address: { street: '987 Marine Drive', city: 'Mumbai', state: 'Maharashtra', zipCode: '400003' },
        bankDetails: { accountNumber: '6789012345', bankName: 'ICICI Bank', ifscCode: 'ICIC0006789', accountHolderName: 'Emily Davis' }
    },
    {
        firstName: 'Robert', lastName: 'Miller', phone: '+91-9876543216',
        dateOfBirth: new Date('1989-12-05'), gender: 'Male',
        department: 'Operations', designation: 'Operations Manager',
        joiningDate: new Date('2019-08-20'),
        address: { street: '147 Whitefield', city: 'Bangalore', state: 'Karnataka', zipCode: '560004' },
        bankDetails: { accountNumber: '7890123456', bankName: 'SBI', ifscCode: 'SBIN0007890', accountHolderName: 'Robert Miller' }
    },
    {
        firstName: 'Lisa', lastName: 'Wilson', phone: '+91-9876543217',
        dateOfBirth: new Date('1994-09-14'), gender: 'Female',
        department: 'IT Support', designation: 'IT Support Specialist',
        joiningDate: new Date('2022-01-05'),
        address: { street: '258 Andheri East', city: 'Mumbai', state: 'Maharashtra', zipCode: '400004' },
        bankDetails: { accountNumber: '8901234567', bankName: 'Axis Bank', ifscCode: 'UTIB0008901', accountHolderName: 'Lisa Wilson' }
    },
    {
        firstName: 'James', lastName: 'Moore', phone: '+91-9876543218',
        dateOfBirth: new Date('1987-06-28'), gender: 'Male',
        department: 'Engineering', designation: 'Lead Engineer',
        joiningDate: new Date('2018-04-12'),
        address: { street: '369 Koramangala', city: 'Bangalore', state: 'Karnataka', zipCode: '560005' },
        bankDetails: { accountNumber: '9012345678', bankName: 'HDFC Bank', ifscCode: 'HDFC0009012', accountHolderName: 'James Moore' }
    },
    {
        firstName: 'Maria', lastName: 'Taylor', phone: '+91-9876543219',
        dateOfBirth: new Date('1996-02-17'), gender: 'Female',
        department: 'Finance', designation: 'Accountant',
        joiningDate: new Date('2021-07-22'),
        address: { street: '741 Bandra West', city: 'Mumbai', state: 'Maharashtra', zipCode: '400005' },
        bankDetails: { accountNumber: '0123456789', bankName: 'ICICI Bank', ifscCode: 'ICIC0001234', accountHolderName: 'Maria Taylor' }
    }
];

const salaryData = [
    { basicSalary: 80000, hra: 32000, allowances: 15000, bonus: 10000, providentFund: 9600, professionalTax: 200 },
    { basicSalary: 70000, hra: 28000, allowances: 12000, bonus: 8000, providentFund: 8400, professionalTax: 200 },
    { basicSalary: 60000, hra: 24000, allowances: 10000, bonus: 5000, providentFund: 7200, professionalTax: 200 },
    { basicSalary: 45000, hra: 18000, allowances: 8000, bonus: 4000, providentFund: 5400, professionalTax: 200 },
    { basicSalary: 55000, hra: 22000, allowances: 9000, bonus: 6000, providentFund: 6600, professionalTax: 200 },
    { basicSalary: 65000, hra: 26000, allowances: 11000, bonus: 7000, providentFund: 7800, professionalTax: 200 },
    { basicSalary: 75000, hra: 30000, allowances: 13000, bonus: 9000, providentFund: 9000, professionalTax: 200 },
    { basicSalary: 40000, hra: 16000, allowances: 7000, bonus: 3000, providentFund: 4800, professionalTax: 200 },
    { basicSalary: 90000, hra: 36000, allowances: 16000, bonus: 12000, providentFund: 10800, professionalTax: 200 },
    { basicSalary: 50000, hra: 20000, allowances: 8500, bonus: 5000, providentFund: 6000, professionalTax: 200 }
];

const seedDatabase = async () => {
    try {
        // Connect to MongoDB
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('✅ Connected to MongoDB');

        // Clear existing data
        await User.deleteMany({});
        await Employee.deleteMany({});
        await SalaryStructure.deleteMany({});
        await Payroll.deleteMany({});
        await AuditLog.deleteMany({});
        console.log('🗑️  Cleared existing data');

        // Create users
        const createdUsers = await User.create(users);
        console.log(`✅ Created ${createdUsers.length} users`);

        // Create employees (skip admin and HR users)
        const employeeUsers = createdUsers.filter(u => u.role === 'Employee');
        const createdEmployees = [];

        for (let i = 0; i < employeesData.length; i++) {
            const employee = await Employee.create({
                ...employeesData[i],
                employeeId: `EMP${String(i + 1).padStart(4, '0')}`,
                email: employeeUsers[i].email,
                user: employeeUsers[i]._id
            });
            createdEmployees.push(employee);
        }
        console.log(`✅ Created ${createdEmployees.length} employees`);

        // Create salary structures
        const adminUser = createdUsers.find(u => u.role === 'Admin');

        for (let i = 0; i < createdEmployees.length; i++) {
            const salary = salaryData[i];
            const annualGross = (salary.basicSalary + salary.hra + salary.allowances + salary.bonus) * 12;

            // Simple tax calculation
            let incomeTax = 0;
            if (annualGross > 250000) {
                if (annualGross <= 500000) {
                    incomeTax = ((annualGross - 250000) * 0.05) / 12;
                } else if (annualGross <= 1000000) {
                    incomeTax = (12500 + (annualGross - 500000) * 0.20) / 12;
                } else {
                    incomeTax = (112500 + (annualGross - 1000000) * 0.30) / 12;
                }
            }

            await SalaryStructure.create({
                employee: createdEmployees[i]._id,
                ...salary,
                incomeTax: Math.round(incomeTax),
                otherDeductions: 0,
                effectiveFrom: new Date('2024-01-01'),
                isActive: true
            });
        }
        console.log(`✅ Created ${createdEmployees.length} salary structures`);

        // Generate payroll for last 3 months
        const currentDate = new Date();
        const months = [];

        for (let i = 2; i >= 0; i--) {
            const date = new Date(currentDate);
            date.setMonth(date.getMonth() - i);
            months.push({ month: date.getMonth() + 1, year: date.getFullYear() });
        }

        let payrollCount = 0;
        for (const { month, year } of months) {
            for (const employee of createdEmployees) {
                try {
                    await generateEmployeePayroll(employee._id, month, year, adminUser._id);
                    payrollCount++;
                } catch (error) {
                    console.error(`Error generating payroll for ${employee.firstName}: ${error.message}`);
                }
            }
        }
        console.log(`✅ Generated ${payrollCount} payroll records`);

        // Approve some payrolls
        const payrolls = await Payroll.find({});
        for (let i = 0; i < Math.floor(payrolls.length * 0.7); i++) {
            payrolls[i].status = 'Approved';
            payrolls[i].approvedBy = adminUser._id;
            payrolls[i].approvedAt = new Date();
            await payrolls[i].save();
        }
        console.log(`✅ Approved ${Math.floor(payrolls.length * 0.7)} payrolls`);

        console.log('\n🎉 Database seeded successfully!');
        console.log('\n📧 Login Credentials:');
        console.log('Super Admin: super@payroll.com / Super@123');
        console.log('Admin: admin@payroll.com / Admin@123');
        console.log('HR: hr@payroll.com / HR@123');
        console.log('Employee: john.doe@payroll.com / Employee@123');

        process.exit(0);
    } catch (error) {
        console.error('❌ Error seeding database:', error);
        process.exit(1);
    }
};

seedDatabase();


import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Bonus from './models/Bonus.js';
import Employee from './models/Employee.js';
import User from './models/User.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '.env') });

const createBonus = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('Connected to MongoDB');

        // Find an employee
        const employee = await Employee.findOne({ employeeId: 'EMP0002' });
        if (!employee) {
            console.log('Employee EMP0002 not found');
            process.exit(1);
        }

        // Create Bonus
        const bonus = await Bonus.create({
            employee: employee._id,
            bonusType: 'Points',
            amount: 500,
            month: new Date().getMonth() + 1,
            year: new Date().getFullYear(),
            reason: 'Exceptional dedication to project',
            description: 'Awarded by Super Admin for Q1 targets',
            status: 'Approved' // Pre-approve it so it looks good
        });

        console.log('Bonus Points Created:', bonus);
        process.exit();
    } catch (error) {
        console.error('Error:', error);
        process.exit(1);
    }
};

createBonus();

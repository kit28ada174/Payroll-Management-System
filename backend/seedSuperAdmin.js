
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from './models/User.js';

import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '.env') });

const seedSuperAdmin = async () => {
    try {
        console.log('Connecting to MongoDB...');
        if (!process.env.MONGODB_URI) {
            throw new Error('MONGODB_URI is undefined. Check .env file path.');
        }
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('MongoDB Connected');

        const superAdminEmail = 'super@payroll.com';
        const superAdminPassword = 'Super@123';
        const superAdminRole = 'SuperAdmin';

        const userExists = await User.findOne({ email: superAdminEmail });

        if (userExists) {
            console.log('Super Admin user already exists');
            // Optional: Update role if it exists but isn't SuperAdmin
            if (userExists.role !== superAdminRole) {
                userExists.role = superAdminRole;
                await userExists.save();
                console.log('Updated existing user role to SuperAdmin');
            }
        } else {
            const user = await User.create({
                email: superAdminEmail,
                password: superAdminPassword,
                role: superAdminRole,
                isActive: true
            });
            console.log(`Super Admin created: ${user.email}`);
        }

        process.exit();
    } catch (error) {
        console.error(`Error: ${error.message}`);
        process.exit(1);
    }
};

seedSuperAdmin();

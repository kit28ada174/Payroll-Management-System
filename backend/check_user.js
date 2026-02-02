import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from './models/User.js';

dotenv.config();

const checkUser = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('Connected to MongoDB');

        const email = 'kit28.24bad115@gmail.com';
        const user = await User.findOne({ email }).select('+securityAnswer'); // properly select hidden field

        if (!user) {
            console.log(`User ${email} NOT FOUND`);
        } else {
            console.log(`User ${email} FOUND`);
            console.log('Security Question:', user.securityQuestion || 'UNDEFINED');
            console.log('Security Answer (Hash):', user.securityAnswer ? 'PRESENT' : 'MISSING');
        }

        process.exit();
    } catch (error) {
        console.error('Error:', error);
        process.exit(1);
    }
};

checkUser();

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from './models/User.js';
import Employee from './models/Employee.js';

dotenv.config();

const cleanupUser = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('Connected to MongoDB');

        const email = 'kit28.24bad115@gmail.com';
        const user = await User.findOne({ email });

        if (user) {
            await User.deleteOne({ _id: user._id });
            await Employee.deleteOne({ user: user._id });
            console.log(`Successfully deleted user and employee records for ${email}`);
        } else {
            console.log(`User ${email} not found, nothing to delete.`);
        }

        process.exit();
    } catch (error) {
        console.error('Error:', error);
        process.exit(1);
    }
};

cleanupUser();

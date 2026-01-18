import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from './models/User.js';

dotenv.config();

mongoose.connect(process.env.MONGODB_URI)
    .then(async () => {
        console.log('Connected to DB');
        const count = await User.countDocuments();
        console.log(`User Count: ${count}`);
        const users = await User.find({}, 'email role');
        console.log('Users:', users);
        process.exit();
    })
    .catch(err => {
        console.error(err);
        process.exit(1);
    });

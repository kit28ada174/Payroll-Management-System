
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from './models/User.js';
import Employee from './models/Employee.js';

dotenv.config();

const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/payroll_db');
        console.log('MongoDB Connected');
    } catch (error) {
        console.error(`Error: ${error.message}`);
        process.exit(1);
    }
};

const fixAdminProfiles = async () => {
    try {
        await connectDB();

        // Find all Admins and HRs
        const admins = await User.find({ role: { $in: ['Admin', 'HR'] } });
        console.log(`Found ${admins.length} Admin/HR users.`);

        for (const user of admins) {
            const employee = await Employee.findOne({ user: user._id });

            if (!employee) {
                if (!user.email) {
                    console.log(`Skipping user ${user._id} - missing email`);
                    continue;
                }

                console.log(`Creating profile for ${user.email} (${user.role})...`);

                // User model only has email. Generate name from email.
                // e.g. admin.user@test.com -> First: Admin, Last: User
                const emailPrefix = user.email.split('@')[0];
                const nameParts = emailPrefix.split(/[._]/); // Split by dot or underscore

                const firstName = nameParts[0].charAt(0).toUpperCase() + nameParts[0].slice(1);
                let lastName = 'User';

                if (nameParts.length > 1) {
                    lastName = nameParts.slice(1).map(p => p.charAt(0).toUpperCase() + p.slice(1)).join(' ');
                } else {
                    lastName = user.role;
                }

                try {
                    const newEmployee = new Employee({
                        user: user._id,
                        employeeId: `ADM-${Date.now().toString().slice(-4)}`, // Random ID
                        firstName,
                        lastName,
                        email: user.email,
                        department: user.role === 'HR' ? 'HR' : 'IT Support',
                        designation: user.role,
                        dateOfJoining: new Date(),
                        phone: '9999999999', // Dummy phone
                        dateOfBirth: new Date('1990-01-01'), // Dummy DOB
                        gender: 'Other', // Dummy gender
                        status: 'Active',
                        salaryStructure: { // Dummy salary structure
                            basicSalary: 50000,
                            hra: 20000,
                            allowances: 10000
                        }
                    });

                    await newEmployee.save();
                    console.log(`✅ Profile created for ${user.email}`);
                } catch (err) {
                    console.error(`Failed to create profile for ${user.email}:`, err.message);
                }
            } else {
                console.log(`Skipping ${user.email} - Profile exists.`);
            }
        }

        console.log('Done!');
        process.exit();
    } catch (error) {
        console.error('Detailed Error in fixAdminProfiles:', error);
        console.error('Stack:', error.stack);
        process.exit(1);
    }
};

fixAdminProfiles();

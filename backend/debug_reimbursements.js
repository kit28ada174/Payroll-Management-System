import mongoose from 'mongoose';
import Reimbursement from './models/Reimbursement.js';
import Employee from './models/Employee.js';
import User from './models/User.js';

const MONGODB_URI = 'mongodb://localhost:27017/payroll_db'; // Hardcoded for safety in debug script

const debugReimbursements = async () => {
    try {
        await mongoose.connect(MONGODB_URI);
        console.log('Connected to MongoDB');

        console.log('Fetching all reimbursements...');
        const reimbursements = await Reimbursement.find({})
            .populate('employee', 'firstName lastName employeeId email department')
            .populate('approvedBy', 'email')
            .sort({ createdAt: -1 });

        console.log(`Found ${reimbursements.length} reimbursements.`);

        if (reimbursements.length > 0) {
            console.log('First reimbursement sample:', JSON.stringify(reimbursements[0], null, 2));

            // Check for orphaned records (where populated employee is null)
            const orphaned = reimbursements.filter(r => !r.employee);
            if (orphaned.length > 0) {
                console.error(`WARNING: Found ${orphaned.length} reimbursements with missing employee data!`);
                console.log('Orphaned IDs:', orphaned.map(r => r._id));
            } else {
                console.log('All reimbursements have valid employee data.');
            }
        } else {
            console.log('No reimbursements found.');
        }

    } catch (error) {
        console.error('Error during debug:', error);
    } finally {
        await mongoose.disconnect();
        process.exit();
    }
};

debugReimbursements();

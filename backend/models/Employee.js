import mongoose from 'mongoose';

const employeeSchema = new mongoose.Schema({
    employeeId: {
        type: String,
        required: true,
        unique: true
    },
    firstName: {
        type: String,
        required: true,
        trim: true
    },
    lastName: {
        type: String,
        required: true,
        trim: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true
    },
    phone: {
        type: String,
        required: true
    },
    dateOfBirth: {
        type: Date,
        required: true
    },
    gender: {
        type: String,
        enum: ['Male', 'Female', 'Other'],
        required: true
    },
    address: {
        street: String,
        city: String,
        state: String,
        zipCode: String,
        country: { type: String, default: 'India' }
    },
    // Student/College Details
    college: {
        type: String, // 'VIT' or 'Other'
        default: 'Other'
    },
    branch: {
        type: String
    },
    division: {
        type: String
    },
    prn: {
        type: String // For VIT students
    },
    branchDivision: {
        type: String // For VIT students if they use a combined field
    },
    department: {
        type: String,
        required: true,
        enum: ['Engineering', 'HR', 'Finance', 'Marketing', 'Sales', 'Operations', 'IT Support']
    },
    designation: {
        type: String,
        required: true
    },
    joiningDate: {
        type: Date,
        required: true,
        default: Date.now
    },
    employmentType: {
        type: String,
        enum: ['Full-Time', 'Part-Time', 'Contract', 'Intern'],
        default: 'Full-Time'
    },
    workLocation: {
        type: String,
        enum: ['Office', 'Remote', 'Hybrid'],
        default: 'Office'
    },
    // Salary & Compensation
    basicSalary: { type: Number, default: 0 },
    hra: { type: Number, default: 0 },
    travelAllowance: { type: Number, default: 0 },
    medicalAllowance: { type: Number, default: 0 },
    bonusIncentive: { type: Number, default: 0 },
    payFrequency: {
        type: String,
        enum: ['Monthly', 'Weekly'],
        default: 'Monthly'
    },
    overtimeEligible: {
        type: Boolean,
        default: false
    },
    bankDetails: {
        accountNumber: String,
        bankName: String,
        ifscCode: String,
        accountHolderName: String,
        paymentMethod: {
            type: String,
            enum: ['Bank Transfer', 'Cheque'],
            default: 'Bank Transfer'
        }
    },
    // Tax & Compliance
    panNumber: String,
    aadhaarNumber: String,
    pfAccountNumber: String,
    esiNumber: String,
    taxRegime: {
        type: String,
        enum: ['Old', 'New'],
        default: 'New'
    },
    profilePicture: {
        type: String, // URL to uploaded image
        default: null
    },
    documents: [{
        type: {
            type: String,
            enum: ['ID Proof', 'Address Proof', 'Educational Certificate', 'Experience Letter', 'Medical Certificate', 'Offer Letter', 'Resume', 'Bank Passbook', 'Other'],
            required: true
        },
        fileName: String,
        fileUrl: String,
        uploadedAt: {
            type: Date,
            default: Date.now
        },
        expiryDate: Date,
        verified: {
            type: Boolean,
            default: false
        }
    }],
    dependents: [{
        name: {
            type: String,
            required: true
        },
        relationship: {
            type: String,
            enum: ['Spouse', 'Child', 'Parent', 'Sibling', 'Other'],
            required: true
        },
        dateOfBirth: Date,
        gender: {
            type: String,
            enum: ['Male', 'Female', 'Other']
        }
    }],
    nominees: [{
        name: {
            type: String,
            required: true
        },
        relationship: {
            type: String,
            required: true
        },
        percentage: {
            type: Number,
            required: true,
            min: 0,
            max: 100
        },
        contactNumber: String,
        address: String
    }],
    emergencyContact: {
        name: String,
        relationship: String,
        phone: String,
        alternatePhone: String,
        address: String
    },
    shift: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Shift'
    },
    reportingTo: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Employee'
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    status: {
        type: String,
        enum: ['Active', 'Inactive', 'On Leave', 'Terminated'],
        default: 'Active'
    },
    // Attendance & Leave Settings
    weeklyOff: {
        type: String,
        default: 'Saturday, Sunday'
    },
    casualLeaveBalance: { type: Number, default: 12 },
    sickLeaveBalance: { type: Number, default: 10 },
    earnedLeaveBalance: { type: Number, default: 15 }
}, {
    timestamps: true
});

// Index for faster queries
employeeSchema.index({ employeeId: 1, email: 1, department: 1 });

export default mongoose.model('Employee', employeeSchema);

import mongoose from 'mongoose';

const settingsSchema = new mongoose.Schema({
    // Company Information
    companyName: {
        type: String,
        default: 'My Company'
    },
    companyAddress: {
        type: String,
        default: ''
    },
    companyEmail: {
        type: String,
        default: 'contact@company.com'
    },
    companyPhone: {
        type: String,
        default: ''
    },
    companyLogo: {
        type: String,
        default: ''
    },

    // Tax Configuration
    taxSlabs: [{
        minIncome: {
            type: Number,
            required: true
        },
        maxIncome: {
            type: Number,
            required: true
        },
        taxRate: {
            type: Number,
            required: true
        }
    }],

    // Leave Policy
    leavePolicy: {
        casualLeave: {
            type: Number,
            default: 12
        },
        sickLeave: {
            type: Number,
            default: 12
        },
        vacationLeave: {
            type: Number,
            default: 15
        }
    },

    // Payroll Settings
    payrollSettings: {
        paymentDay: {
            type: Number,
            default: 1,
            min: 1,
            max: 31
        },
        currency: {
            type: String,
            default: 'INR'
        },
        currencySymbol: {
            type: String,
            default: '₹'
        }
    },

    // System Preferences
    emailNotifications: {
        type: Boolean,
        default: true
    },

    // Singleton pattern - only one settings document
    isSingleton: {
        type: Boolean,
        default: true,
        unique: true
    }
}, {
    timestamps: true
});

// Default tax slabs (India)
settingsSchema.pre('save', function (next) {
    if (this.isNew && (!this.taxSlabs || this.taxSlabs.length === 0)) {
        this.taxSlabs = [
            { minIncome: 0, maxIncome: 250000, taxRate: 0 },
            { minIncome: 250001, maxIncome: 500000, taxRate: 5 },
            { minIncome: 500001, maxIncome: 1000000, taxRate: 20 },
            { minIncome: 1000001, maxIncome: Infinity, taxRate: 30 }
        ];
    }
    next();
});

const Settings = mongoose.model('Settings', settingsSchema);

export default Settings;

import mongoose from 'mongoose';

const leaveSchema = new mongoose.Schema({
    employee: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Employee',
        required: true
    },
    leaveType: {
        type: String,
        enum: ['Casual', 'Sick', 'Earned', 'Maternity', 'Paternity', 'Unpaid', 'Compensatory'],
        required: true
    },
    startDate: {
        type: Date,
        required: true
    },
    endDate: {
        type: Date,
        required: true
    },
    days: {
        type: Number,
        required: true
    },
    reason: {
        type: String,
        required: true
    },
    status: {
        type: String,
        enum: ['Pending', 'Approved', 'Rejected', 'Cancelled'],
        default: 'Pending'
    },
    approvedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    approvedAt: Date,
    rejectedReason: String,
    documents: [{
        fileName: String,
        fileUrl: String,
        uploadedAt: {
            type: Date,
            default: Date.now
        }
    }],
    isEmergency: {
        type: Boolean,
        default: false
    },
    contactDuringLeave: {
        phone: String,
        address: String
    },
    handoverTo: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Employee'
    },
    comments: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        comment: String,
        createdAt: {
            type: Date,
            default: Date.now
        }
    }]
}, {
    timestamps: true
});

// Indexes
leaveSchema.index({ employee: 1, startDate: 1 });
leaveSchema.index({ status: 1 });
leaveSchema.index({ leaveType: 1 });

// Method to calculate working days (excluding weekends)
leaveSchema.methods.calculateWorkingDays = function () {
    let count = 0;
    const current = new Date(this.startDate);
    const end = new Date(this.endDate);

    while (current <= end) {
        const dayOfWeek = current.getDay();
        // Exclude Sundays (0) - can be customized based on company policy
        if (dayOfWeek !== 0) {
            count++;
        }
        current.setDate(current.getDate() + 1);
    }

    return count;
};

// Pre-save hook to calculate days
leaveSchema.pre('save', function (next) {
    if (this.isModified('startDate') || this.isModified('endDate')) {
        this.days = this.calculateWorkingDays();
    }
    next();
});

const Leave = mongoose.model('Leave', leaveSchema);

export default Leave;

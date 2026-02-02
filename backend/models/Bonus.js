import mongoose from 'mongoose';

const bonusSchema = new mongoose.Schema({
    employee: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Employee',
        required: true
    },
    bonusType: {
        type: String,
        enum: ['Performance', 'Referral', 'Festival', 'Sales', 'Retention', 'Joining', 'Points', 'Other'],
        required: true
    },
    amount: {
        type: Number,
        required: true,
        min: 0
    },
    month: {
        type: Number,
        required: true,
        min: 1,
        max: 12
    },
    year: {
        type: Number,
        required: true
    },
    reason: {
        type: String,
        required: true
    },
    description: {
        type: String
    },
    approvedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    approvalDate: {
        type: Date
    },
    status: {
        type: String,
        enum: ['Pending', 'Recommended', 'Approved', 'Rejected', 'Paid'],
        default: 'Pending'
    },
    recommendedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    recommendationDate: {
        type: Date
    },
    rejectedReason: {
        type: String
    },
    paidInPayroll: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Payroll'
    },
    paidDate: {
        type: Date
    }
}, {
    timestamps: true
});

// Indexes for faster queries
bonusSchema.index({ employee: 1, month: 1, year: 1 });
bonusSchema.index({ status: 1 });
bonusSchema.index({ bonusType: 1 });

// Virtual for display name
bonusSchema.virtual('displayName').get(function () {
    return `${this.bonusType} Bonus - ${this.month}/${this.year}`;
});

// Method to approve bonus
bonusSchema.methods.approve = function (approvedBy) {
    this.status = 'Approved';
    this.approvedBy = approvedBy;
    this.approvalDate = new Date();
    return this.save();
};

// Method to reject bonus
bonusSchema.methods.reject = function (reason, rejectedBy) {
    this.status = 'Rejected';
    this.rejectedReason = reason;
    this.approvedBy = rejectedBy;
    this.approvalDate = new Date();
    return this.save();
};

// Method to mark as paid
bonusSchema.methods.markAsPaid = function (payrollId) {
    this.status = 'Paid';
    this.paidInPayroll = payrollId;
    this.paidDate = new Date();
    return this.save();
};

// Static method to get pending bonuses
bonusSchema.statics.getPendingBonuses = function () {
    return this.find({ status: 'Pending' })
        .populate('employee', 'firstName lastName employeeId email')
        .sort({ createdAt: -1 });
};

// Static method to get approved bonuses for a month
bonusSchema.statics.getApprovedBonusesForMonth = function (month, year) {
    return this.find({
        month,
        year,
        status: 'Approved'
    }).populate('employee', 'firstName lastName employeeId');
};

// Static method to get employee bonuses
bonusSchema.statics.getEmployeeBonuses = function (employeeId, year = null) {
    const query = { employee: employeeId };
    if (year) query.year = year;

    return this.find(query)
        .sort({ year: -1, month: -1 })
        .populate('approvedBy', 'email');
};

export default mongoose.model('Bonus', bonusSchema);

import mongoose from 'mongoose';

const salaryRevisionSchema = new mongoose.Schema({
    employee: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Employee',
        required: true
    },
    oldSalary: {
        type: Number,
        required: true
    },
    newSalary: {
        type: Number,
        required: true
    },
    incrementPercentage: {
        type: Number,
        required: true
    },
    incrementAmount: {
        type: Number,
        required: true
    },
    effectiveFrom: {
        type: Date,
        required: true
    },
    reason: {
        type: String,
        required: true,
        enum: ['Annual Increment', 'Promotion', 'Performance', 'Market Adjustment', 'Retention', 'Other']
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
        enum: ['Pending', 'Approved', 'Rejected', 'Implemented'],
        default: 'Pending'
    },
    rejectedReason: {
        type: String
    },
    implementedDate: {
        type: Date
    }
}, {
    timestamps: true
});

// Indexes
salaryRevisionSchema.index({ employee: 1, effectiveFrom: 1 });
salaryRevisionSchema.index({ status: 1 });

// Pre-save middleware to calculate increment
salaryRevisionSchema.pre('save', function (next) {
    if (this.isNew || this.isModified('oldSalary') || this.isModified('newSalary')) {
        this.incrementAmount = this.newSalary - this.oldSalary;
        this.incrementPercentage = ((this.incrementAmount / this.oldSalary) * 100).toFixed(2);
    }
    next();
});

// Method to approve revision
salaryRevisionSchema.methods.approve = function (approvedBy) {
    this.status = 'Approved';
    this.approvedBy = approvedBy;
    this.approvalDate = new Date();
    return this.save();
};

// Method to reject revision
salaryRevisionSchema.methods.reject = function (reason, rejectedBy) {
    this.status = 'Rejected';
    this.rejectedReason = reason;
    this.approvedBy = rejectedBy;
    this.approvalDate = new Date();
    return this.save();
};

// Method to implement revision
salaryRevisionSchema.methods.implement = async function () {
    const Employee = mongoose.model('Employee');

    // Update employee salary
    await Employee.findByIdAndUpdate(this.employee, {
        salary: this.newSalary
    });

    this.status = 'Implemented';
    this.implementedDate = new Date();
    return this.save();
};

// Static method to get pending revisions
salaryRevisionSchema.statics.getPendingRevisions = function () {
    return this.find({ status: 'Pending' })
        .populate('employee', 'firstName lastName employeeId email department salary')
        .sort({ createdAt: -1 });
};

// Static method to get employee revision history
salaryRevisionSchema.statics.getEmployeeRevisions = function (employeeId) {
    return this.find({ employee: employeeId })
        .sort({ effectiveFrom: -1 })
        .populate('approvedBy', 'email');
};

export default mongoose.model('SalaryRevision', salaryRevisionSchema);

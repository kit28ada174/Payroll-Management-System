import mongoose from 'mongoose';

const arrearsSchema = new mongoose.Schema({
    employee: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Employee',
        required: true
    },
    arrearType: {
        type: String,
        enum: ['Salary Revision', 'Bonus', 'Allowance', 'Overtime', 'Leave Encashment', 'Other'],
        required: true
    },
    amount: {
        type: Number,
        required: true,
        min: 0
    },
    fromMonth: {
        type: Number,
        required: true,
        min: 1,
        max: 12
    },
    fromYear: {
        type: Number,
        required: true
    },
    toMonth: {
        type: Number,
        required: true,
        min: 1,
        max: 12
    },
    toYear: {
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
    relatedRevision: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'SalaryRevision'
    },
    status: {
        type: String,
        enum: ['Pending', 'Approved', 'Paid'],
        default: 'Pending'
    },
    approvedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    approvalDate: {
        type: Date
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

// Indexes
arrearsSchema.index({ employee: 1, status: 1 });
arrearsSchema.index({ fromMonth: 1, fromYear: 1 });

// Virtual for period display
arrearsSchema.virtual('period').get(function () {
    return `${this.fromMonth}/${this.fromYear} - ${this.toMonth}/${this.toYear}`;
});

// Method to approve arrears
arrearsSchema.methods.approve = function (approvedBy) {
    this.status = 'Approved';
    this.approvedBy = approvedBy;
    this.approvalDate = new Date();
    return this.save();
};

// Method to mark as paid
arrearsSchema.methods.markAsPaid = function (payrollId) {
    this.status = 'Paid';
    this.paidInPayroll = payrollId;
    this.paidDate = new Date();
    return this.save();
};

// Static method to create arrears from salary revision
arrearsSchema.statics.createFromRevision = async function (revision) {
    const Employee = mongoose.model('Employee');
    const employee = await Employee.findById(revision.employee);

    if (!employee) throw new Error('Employee not found');

    const effectiveDate = new Date(revision.effectiveFrom);
    const currentDate = new Date();

    // Calculate months between effective date and current date
    const monthsDiff = (currentDate.getFullYear() - effectiveDate.getFullYear()) * 12
        + (currentDate.getMonth() - effectiveDate.getMonth());

    if (monthsDiff <= 0) return null; // No arrears needed

    const monthlyIncrement = revision.incrementAmount;
    const totalArrears = monthlyIncrement * monthsDiff;

    const arrears = new this({
        employee: revision.employee,
        arrearType: 'Salary Revision',
        amount: totalArrears,
        fromMonth: effectiveDate.getMonth() + 1,
        fromYear: effectiveDate.getFullYear(),
        toMonth: currentDate.getMonth() + 1,
        toYear: currentDate.getFullYear(),
        reason: `Arrears for salary revision effective from ${effectiveDate.toLocaleDateString()}`,
        relatedRevision: revision._id,
        status: 'Approved',
        approvedBy: revision.approvedBy,
        approvalDate: new Date()
    });

    return arrears.save();
};

// Static method to get pending arrears
arrearsSchema.statics.getPendingArrears = function () {
    return this.find({ status: 'Pending' })
        .populate('employee', 'firstName lastName employeeId email')
        .sort({ createdAt: -1 });
};

// Static method to get approved arrears for payroll
arrearsSchema.statics.getApprovedArrearsForPayroll = function () {
    return this.find({ status: 'Approved' })
        .populate('employee', 'firstName lastName employeeId');
};

// Static method to get employee arrears
arrearsSchema.statics.getEmployeeArrears = function (employeeId) {
    return this.find({ employee: employeeId })
        .sort({ createdAt: -1 })
        .populate('approvedBy', 'email')
        .populate('relatedRevision');
};

export default mongoose.model('Arrears', arrearsSchema);

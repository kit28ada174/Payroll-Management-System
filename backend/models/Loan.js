import mongoose from 'mongoose';

const loanSchema = new mongoose.Schema({
    employee: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Employee',
        required: true
    },
    loanType: {
        type: String,
        enum: ['Personal', 'Emergency', 'Advance', 'Education', 'Medical', 'Housing'],
        required: true
    },
    principalAmount: {
        type: Number,
        required: true,
        min: 0
    },
    interestRate: {
        type: Number,
        required: true,
        min: 0,
        max: 100,
        default: 0
    },
    tenure: {
        type: Number,
        required: true,
        min: 1,
        max: 60 // Maximum 5 years
    },
    emiAmount: {
        type: Number,
        required: true
    },
    totalAmount: {
        type: Number,
        required: true
    },
    outstandingAmount: {
        type: Number,
        required: true
    },

    applicationDate: {
        type: Date,
        default: Date.now
    },
    approvalDate: {
        type: Date
    },
    disbursementDate: {
        type: Date
    },

    status: {
        type: String,
        enum: ['Pending', 'Verified', 'Approved', 'Rejected', 'Disbursed', 'Active', 'Closed', 'Cancelled'],
        default: 'Pending'
    },
    verificationStatus: {
        type: String,
        enum: ['Pending', 'Verified', 'Rejected'],
        default: 'Pending'
    },
    verifiedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    verificationDate: {
        type: Date
    },
    approvedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    rejectedReason: {
        type: String
    },

    reason: {
        type: String,
        required: true
    },

    repayments: [{
        month: {
            type: Number,
            required: true
        },
        year: {
            type: Number,
            required: true
        },
        amount: {
            type: Number,
            required: true
        },
        payroll: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Payroll'
        },
        paidDate: {
            type: Date
        },
        status: {
            type: String,
            enum: ['Pending', 'Paid'],
            default: 'Pending'
        }
    }]
}, {
    timestamps: true
});

// Indexes
loanSchema.index({ employee: 1, status: 1 });
loanSchema.index({ status: 1 });

// Pre-save middleware to calculate EMI and total amount
loanSchema.pre('save', function (next) {
    if (this.isNew || this.isModified('principalAmount') || this.isModified('interestRate') || this.isModified('tenure')) {
        // Calculate EMI using formula: EMI = [P x R x (1+R)^N] / [(1+R)^N-1]
        const P = this.principalAmount;
        const annualRate = this.interestRate;
        const N = this.tenure;

        if (annualRate === 0) {
            // No interest
            this.emiAmount = Math.round(P / N);
            this.totalAmount = P;
        } else {
            const R = annualRate / (12 * 100); // Monthly interest rate
            const emi = (P * R * Math.pow(1 + R, N)) / (Math.pow(1 + R, N) - 1);
            this.emiAmount = Math.round(emi);
            this.totalAmount = Math.round(this.emiAmount * N);
        }

        if (this.isNew) {
            this.outstandingAmount = this.totalAmount;
        }
    }
    next();
});

// Method to approve loan
loanSchema.methods.approve = function (approvedBy) {
    this.status = 'Approved';
    this.approvedBy = approvedBy;
    this.approvalDate = new Date();
    return this.save();
};

// Method to verify loan (HR)
loanSchema.methods.verify = function (verifiedBy) {
    this.verificationStatus = 'Verified';
    this.status = 'Verified'; // Update main status to Verified so Admin knows it's ready
    this.verifiedBy = verifiedBy;
    this.verificationDate = new Date();
    return this.save();
};

// Method to reject loan
loanSchema.methods.reject = function (reason, rejectedBy) {
    this.status = 'Rejected';
    this.rejectedReason = reason;
    this.approvedBy = rejectedBy;
    this.approvalDate = new Date();
    return this.save();
};

// Method to disburse loan
loanSchema.methods.disburse = function () {
    this.status = 'Active';
    this.disbursementDate = new Date();
    return this.save();
};

// Method to record repayment
loanSchema.methods.recordRepayment = function (month, year, payrollId) {
    const repayment = {
        month,
        year,
        amount: this.emiAmount,
        payroll: payrollId,
        paidDate: new Date(),
        status: 'Paid'
    };

    this.repayments.push(repayment);
    this.outstandingAmount = Math.max(0, this.outstandingAmount - this.emiAmount);

    // Check if loan is fully paid
    if (this.outstandingAmount === 0) {
        this.status = 'Closed';
    }

    return this.save();
};

// Method to get repayment schedule
loanSchema.methods.getRepaymentSchedule = function () {
    const schedule = [];
    const startDate = this.disbursementDate || new Date();
    let balance = this.totalAmount;

    for (let i = 0; i < this.tenure; i++) {
        const dueDate = new Date(startDate);
        dueDate.setMonth(dueDate.getMonth() + i + 1);

        const principal = this.emiAmount - (balance * (this.interestRate / (12 * 100)));
        const interest = this.emiAmount - principal;
        balance -= principal;

        schedule.push({
            installmentNo: i + 1,
            dueDate,
            emiAmount: this.emiAmount,
            principal: Math.round(principal),
            interest: Math.round(interest),
            balance: Math.max(0, Math.round(balance)),
            status: this.repayments[i]?.status || 'Pending'
        });
    }

    return schedule;
};

// Static method to get pending loans
loanSchema.statics.getPendingLoans = function () {
    return this.find({ status: 'Pending' })
        .populate('employee', 'firstName lastName employeeId email department salary')
        .sort({ createdAt: -1 });
};

// Static method to get active loans
loanSchema.statics.getActiveLoans = function () {
    return this.find({ status: 'Active' })
        .populate('employee', 'firstName lastName employeeId')
        .sort({ disbursementDate: -1 });
};

// Static method to get employee loans
loanSchema.statics.getEmployeeLoans = function (employeeId) {
    return this.find({ employee: employeeId })
        .sort({ createdAt: -1 })
        .populate('approvedBy', 'email');
};

// Static method to get loans for payroll deduction
loanSchema.statics.getLoansForDeduction = function () {
    return this.find({ status: 'Active' })
        .populate('employee', 'firstName lastName employeeId');
};

export default mongoose.model('Loan', loanSchema);

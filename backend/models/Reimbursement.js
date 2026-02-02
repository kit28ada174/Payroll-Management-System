import mongoose from 'mongoose';

const reimbursementSchema = new mongoose.Schema({
    employee: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Employee',
        required: true
    },
    reimbursementType: {
        type: String,
        enum: ['Travel', 'Medical', 'Food', 'Mobile', 'Internet', 'Education', 'Relocation', 'Other'],
        required: true
    },
    amount: {
        type: Number,
        required: true,
        min: 0
    },
    billDate: {
        type: Date,
        required: true
    },
    description: {
        type: String,
        required: true
    },
    attachments: [{
        fileName: String,
        fileUrl: String,
        fileSize: Number,
        uploadedAt: {
            type: Date,
            default: Date.now
        }
    }],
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
    approvedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    approvalDate: {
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
    },
    month: {
        type: Number,
        min: 1,
        max: 12
    },
    year: {
        type: Number
    }
}, {
    timestamps: true
});

// Indexes
reimbursementSchema.index({ employee: 1, status: 1 });
reimbursementSchema.index({ reimbursementType: 1 });
reimbursementSchema.index({ billDate: 1 });

// Pre-save middleware to set month and year
reimbursementSchema.pre('save', function (next) {
    if (this.billDate) {
        const date = new Date(this.billDate);
        this.month = date.getMonth() + 1;
        this.year = date.getFullYear();
    }
    next();
});

// Method to approve reimbursement
reimbursementSchema.methods.approve = function (approvedBy) {
    this.status = 'Approved';
    this.approvedBy = approvedBy;
    this.approvalDate = new Date();
    return this.save();
};

// Method to reject reimbursement
reimbursementSchema.methods.reject = function (reason, rejectedBy) {
    this.status = 'Rejected';
    this.rejectedReason = reason;
    this.approvedBy = rejectedBy;
    this.approvalDate = new Date();
    return this.save();
};

// Method to mark as paid
reimbursementSchema.methods.markAsPaid = function (payrollId) {
    this.status = 'Paid';
    this.paidInPayroll = payrollId;
    this.paidDate = new Date();
    return this.save();
};

// Static method to get pending reimbursements
reimbursementSchema.statics.getPendingReimbursements = function () {
    return this.find({ status: 'Pending' })
        .populate('employee', 'firstName lastName employeeId email department')
        .sort({ createdAt: -1 });
};

// Static method to get approved reimbursements for payroll
reimbursementSchema.statics.getApprovedReimbursementsForPayroll = function (month, year) {
    return this.find({
        status: 'Approved',
        $or: [
            { month, year },
            {
                approvalDate: {
                    $gte: new Date(year, month - 1, 1),
                    $lt: new Date(year, month, 1)
                }
            }
        ]
    }).populate('employee', 'firstName lastName employeeId');
};

// Static method to get employee reimbursements
reimbursementSchema.statics.getEmployeeReimbursements = function (employeeId, year = null) {
    const query = { employee: employeeId };
    if (year) query.year = year;

    return this.find(query)
        .sort({ billDate: -1 })
        .populate('approvedBy', 'email');
};

// Static method to get reimbursement analytics
reimbursementSchema.statics.getAnalytics = async function (startDate, endDate) {
    return this.aggregate([
        {
            $match: {
                billDate: { $gte: startDate, $lte: endDate },
                status: { $in: ['Approved', 'Paid'] }
            }
        },
        {
            $group: {
                _id: '$reimbursementType',
                totalAmount: { $sum: '$amount' },
                count: { $sum: 1 }
            }
        },
        {
            $sort: { totalAmount: -1 }
        }
    ]);
};

export default mongoose.model('Reimbursement', reimbursementSchema);

import mongoose from 'mongoose';

const payrollSchema = new mongoose.Schema({
    employee: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Employee',
        required: true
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
    salaryStructure: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'SalaryStructure',
        required: true
    },
    // Snapshot of salary components at generation time
    basicSalary: { type: Number, required: true },
    hra: { type: Number, default: 0 },
    allowances: { type: Number, default: 0 },

    // Phase 2 Additions
    bonus: { type: Number, default: 0 },
    reimbursement: { type: Number, default: 0 },
    arrears: { type: Number, default: 0 },

    // Phase 2 Deductions
    providentFund: { type: Number, default: 0 },
    professionalTax: { type: Number, default: 0 },
    incomeTax: { type: Number, default: 0 }, // TDS
    esi: { type: Number, default: 0 },
    loanDeduction: { type: Number, default: 0 },
    otherDeductions: { type: Number, default: 0 },

    // References for Phase 2
    bonuses: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Bonus' }],
    reimbursements: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Reimbursement' }],
    arrearsList: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Arrears' }],
    loans: [{
        loan: { type: mongoose.Schema.Types.ObjectId, ref: 'Loan' },
        amount: Number
    }],
    grossSalary: { type: Number, required: true },
    totalDeductions: { type: Number, required: true },
    netSalary: { type: Number, required: true },
    workingDays: {
        type: Number,
        default: 30
    },
    presentDays: {
        type: Number,
        default: 30
    },
    status: {
        type: String,
        enum: ['Pending', 'Approved', 'Locked', 'Rejected'],
        default: 'Pending'
    },
    generatedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    approvedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    approvedAt: Date,
    lockedAt: Date,
    remarks: String
}, {
    timestamps: true
});

// Compound index for unique payroll per employee per month/year
payrollSchema.index({ employee: 1, month: 1, year: 1 }, { unique: true });

export default mongoose.model('Payroll', payrollSchema);

import mongoose from 'mongoose';

const salaryStructureSchema = new mongoose.Schema({
    employee: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Employee',
        required: true
    },
    basicSalary: {
        type: Number,
        required: true,
        min: 0
    },
    hra: {
        type: Number,
        default: 0,
        min: 0
    },
    allowances: {
        type: Number,
        default: 0,
        min: 0
    },
    bonus: {
        type: Number,
        default: 0,
        min: 0
    },
    providentFund: {
        type: Number,
        default: 0,
        min: 0
    },
    professionalTax: {
        type: Number,
        default: 0,
        min: 0
    },
    incomeTax: {
        type: Number,
        default: 0,
        min: 0
    },
    otherDeductions: {
        type: Number,
        default: 0,
        min: 0
    },
    effectiveFrom: {
        type: Date,
        required: true,
        default: Date.now
    },
    isActive: {
        type: Boolean,
        default: true
    }
}, {
    timestamps: true
});

// Virtual for gross salary
salaryStructureSchema.virtual('grossSalary').get(function () {
    return this.basicSalary + this.hra + this.allowances + this.bonus;
});

// Virtual for total deductions
salaryStructureSchema.virtual('totalDeductions').get(function () {
    return this.providentFund + this.professionalTax + this.incomeTax + this.otherDeductions;
});

// Virtual for net salary
salaryStructureSchema.virtual('netSalary').get(function () {
    return this.grossSalary - this.totalDeductions;
});

// Ensure virtuals are included in JSON
salaryStructureSchema.set('toJSON', { virtuals: true });
salaryStructureSchema.set('toObject', { virtuals: true });

// Index for faster queries
salaryStructureSchema.index({ employee: 1, effectiveFrom: -1 });

export default mongoose.model('SalaryStructure', salaryStructureSchema);

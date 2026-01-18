import mongoose from 'mongoose';

const statutoryComplianceSchema = new mongoose.Schema({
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

    // Salary Components
    basicSalary: {
        type: Number,
        required: true
    },
    grossSalary: {
        type: Number,
        required: true
    },

    // PF (Provident Fund) Details
    pfEnabled: {
        type: Boolean,
        default: true
    },
    pfApplicable: {
        type: Boolean,
        default: true
    },
    employeePF: {
        type: Number,
        default: 0
    },
    employerPF: {
        type: Number,
        default: 0
    },
    pfNumber: {
        type: String
    },

    // ESI (Employee State Insurance) Details
    esiEnabled: {
        type: Boolean,
        default: false
    },
    esiEligible: {
        type: Boolean,
        default: false
    },
    employeeESI: {
        type: Number,
        default: 0
    },
    employerESI: {
        type: Number,
        default: 0
    },
    esiNumber: {
        type: String
    },

    // Professional Tax
    professionalTax: {
        type: Number,
        default: 0
    },
    state: {
        type: String,
        default: 'Maharashtra'
    },

    // TDS (Tax Deducted at Source)
    tdsEnabled: {
        type: Boolean,
        default: false
    },
    annualIncome: {
        type: Number,
        default: 0
    },
    taxableIncome: {
        type: Number,
        default: 0
    },
    tdsAmount: {
        type: Number,
        default: 0
    },
    panNumber: {
        type: String
    },

    // Metadata
    payroll: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Payroll'
    }
}, {
    timestamps: true
});

// Indexes
statutoryComplianceSchema.index({ employee: 1, month: 1, year: 1 }, { unique: true });
statutoryComplianceSchema.index({ month: 1, year: 1 });

// Pre-save middleware to calculate statutory deductions
statutoryComplianceSchema.pre('save', function (next) {
    // Calculate PF (12% of basic salary, applicable if basic <= 15000)
    if (this.pfEnabled && this.basicSalary <= 15000) {
        this.pfApplicable = true;
        this.employeePF = Math.round(this.basicSalary * 0.12);
        this.employerPF = Math.round(this.basicSalary * 0.12);
    } else if (this.pfEnabled) {
        // For basic > 15000, PF is calculated on 15000
        this.pfApplicable = true;
        this.employeePF = Math.round(15000 * 0.12);
        this.employerPF = Math.round(15000 * 0.12);
    } else {
        this.pfApplicable = false;
        this.employeePF = 0;
        this.employerPF = 0;
    }

    // Calculate ESI (0.75% employee, 3.25% employer, applicable if gross <= 21000)
    if (this.esiEnabled && this.grossSalary <= 21000) {
        this.esiEligible = true;
        this.employeeESI = Math.round(this.grossSalary * 0.0075);
        this.employerESI = Math.round(this.grossSalary * 0.0325);
    } else {
        this.esiEligible = false;
        this.employeeESI = 0;
        this.employerESI = 0;
    }

    // Calculate Professional Tax (Maharashtra rates)
    this.professionalTax = this.calculateProfessionalTax(this.grossSalary, this.state);

    // Calculate TDS if enabled
    if (this.tdsEnabled) {
        this.annualIncome = this.grossSalary * 12;
        this.taxableIncome = this.calculateTaxableIncome(this.annualIncome);
        this.tdsAmount = this.calculateTDS(this.taxableIncome);
    } else {
        this.tdsAmount = 0;
    }

    next();
});

// Method to calculate Professional Tax based on state
statutoryComplianceSchema.methods.calculateProfessionalTax = function (monthlySalary, state) {
    if (state === 'Maharashtra') {
        if (monthlySalary <= 7500) return 0;
        if (monthlySalary <= 10000) return 175;
        return 200;
    }

    // Add other state rules here
    if (state === 'Karnataka') {
        if (monthlySalary <= 15000) return 0;
        return 200;
    }

    return 0; // Default for states without PT
};

// Method to calculate taxable income (after standard deduction)
statutoryComplianceSchema.methods.calculateTaxableIncome = function (annualIncome) {
    const standardDeduction = 50000; // Standard deduction
    const section80C = 150000; // Assuming max 80C deduction

    let taxableIncome = annualIncome - standardDeduction - section80C;
    return Math.max(0, taxableIncome);
};

// Method to calculate TDS (Old Tax Regime)
statutoryComplianceSchema.methods.calculateTDS = function (taxableIncome) {
    let tax = 0;

    if (taxableIncome <= 250000) {
        tax = 0;
    } else if (taxableIncome <= 500000) {
        tax = (taxableIncome - 250000) * 0.05;
    } else if (taxableIncome <= 1000000) {
        tax = 12500 + (taxableIncome - 500000) * 0.20;
    } else {
        tax = 112500 + (taxableIncome - 1000000) * 0.30;
    }

    // Add 4% cess
    tax = tax * 1.04;

    // Monthly TDS
    return Math.round(tax / 12);
};

// Static method to get compliance report
statutoryComplianceSchema.statics.getComplianceReport = function (month, year) {
    return this.find({ month, year })
        .populate('employee', 'firstName lastName employeeId department')
        .sort({ 'employee.employeeId': 1 });
};

// Static method to get PF report
statutoryComplianceSchema.statics.getPFReport = function (month, year) {
    return this.find({
        month,
        year,
        pfApplicable: true
    })
        .populate('employee', 'firstName lastName employeeId pfNumber')
        .select('employee basicSalary employeePF employerPF pfNumber');
};

// Static method to get ESI report
statutoryComplianceSchema.statics.getESIReport = function (month, year) {
    return this.find({
        month,
        year,
        esiEligible: true
    })
        .populate('employee', 'firstName lastName employeeId esiNumber')
        .select('employee grossSalary employeeESI employerESI esiNumber');
};

// Static method to get TDS report
statutoryComplianceSchema.statics.getTDSReport = function (month, year) {
    return this.find({
        month,
        year,
        tdsEnabled: true,
        tdsAmount: { $gt: 0 }
    })
        .populate('employee', 'firstName lastName employeeId panNumber')
        .select('employee annualIncome taxableIncome tdsAmount panNumber');
};

export default mongoose.model('StatutoryCompliance', statutoryComplianceSchema);

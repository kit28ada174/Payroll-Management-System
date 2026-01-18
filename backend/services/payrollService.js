import SalaryStructure from '../models/SalaryStructure.js';
import Payroll from '../models/Payroll.js';
import Employee from '../models/Employee.js';
import { getPayrollEnhancements, markEnhancementsAsPaid } from './payrollEnhancementService.js';

// Tax slabs configuration (can be made dynamic via DB in future)
const TAX_SLABS = [
    { min: 0, max: 250000, rate: 0 },
    { min: 250001, max: 500000, rate: 5 },
    { min: 500001, max: 1000000, rate: 20 },
    { min: 1000001, max: Infinity, rate: 30 }
];

/**
 * Calculate income tax based on annual salary
 */
export const calculateIncomeTax = (annualSalary) => {
    let tax = 0;

    for (const slab of TAX_SLABS) {
        if (annualSalary > slab.min) {
            const taxableAmount = Math.min(annualSalary, slab.max) - slab.min;
            tax += (taxableAmount * slab.rate) / 100;
        }
    }

    return Math.round(tax / 12); // Monthly tax
};

/**
 * Calculate complete salary breakdown
 */
export const calculateSalary = (salaryStructure) => {
    const grossSalary =
        salaryStructure.basicSalary +
        salaryStructure.hra +
        salaryStructure.allowances +
        salaryStructure.bonus;

    const totalDeductions =
        salaryStructure.providentFund +
        salaryStructure.professionalTax +
        salaryStructure.incomeTax +
        salaryStructure.otherDeductions;

    const netSalary = grossSalary - totalDeductions;

    return {
        grossSalary,
        totalDeductions,
        netSalary
    };
};

/**
 * Generate payroll for a specific employee and month
 */


export const generateEmployeePayroll = async (employeeId, month, year, generatedBy) => {
    // Get employee
    const employee = await Employee.findById(employeeId);
    if (!employee) {
        throw new Error('Employee not found');
    }

    // Get active salary structure
    const salaryStructure = await SalaryStructure.findOne({
        employee: employeeId,
        isActive: true
    }).sort({ effectiveFrom: -1 });

    if (!salaryStructure) {
        throw new Error(`No active salary structure found for employee ${employee.firstName} ${employee.lastName}`);
    }

    // Check if payroll already exists
    const existingPayroll = await Payroll.findOne({
        employee: employeeId,
        month,
        year
    });

    if (existingPayroll) {
        throw new Error(`Payroll already exists for ${employee.firstName} ${employee.lastName} for ${month}/${year}`);
    }

    // --- Phase 2: Enhanced Calculation ---
    const enhancements = await getPayrollEnhancements(employeeId, month, year, salaryStructure);

    // base salary structure (we use standard calculation but override deductions/additions with enhanced ones)
    // Actually, calculateSalary function above is simple. We should do it here.

    const grossSalary =
        salaryStructure.basicSalary +
        salaryStructure.hra +
        salaryStructure.allowances +
        enhancements.additions.bonus +
        enhancements.additions.reimbursement +
        enhancements.additions.arrears;

    const totalDeductions =
        enhancements.deductions.pf +
        enhancements.deductions.esi +
        enhancements.deductions.pt +
        enhancements.deductions.tds +
        enhancements.deductions.lnDeduction +
        salaryStructure.otherDeductions;

    const netSalary = grossSalary - totalDeductions;

    // Create payroll record
    const payroll = await Payroll.create({
        employee: employeeId,
        month,
        year,
        salaryStructure: salaryStructure._id,
        basicSalary: salaryStructure.basicSalary,
        hra: salaryStructure.hra,
        allowances: salaryStructure.allowances,

        // Phase 2 Additions
        bonus: enhancements.additions.bonus,
        reimbursement: enhancements.additions.reimbursement,
        arrears: enhancements.additions.arrears,

        // Phase 2 Deductions
        providentFund: enhancements.deductions.pf,
        esi: enhancements.deductions.esi,
        professionalTax: enhancements.deductions.pt,
        incomeTax: enhancements.deductions.tds, // TDS
        loanDeduction: enhancements.deductions.lnDeduction,
        otherDeductions: salaryStructure.otherDeductions,

        // References
        bonuses: enhancements.meta.bonusIds,
        reimbursements: enhancements.meta.reimbursementIds,
        arrearsList: enhancements.meta.arrearIds,
        loans: enhancements.meta.loans.map(l => ({ loan: l.loanId, amount: l.amount })),

        grossSalary,
        totalDeductions,
        netSalary,
        generatedBy,
        status: 'Pending'
    });

    // Mark items as paid (or linked) - Actually we should do this ONLY when payroll is APPROVED, not generated.
    // But current flow might expect immediate linkage.
    // Standard practice: mark them as "Processing" or linked.
    // For now, let's leave them as Approved until Payroll is Approved.
    // We need to hook into the APPROVE route to mark them paid.

    return payroll;
};

/**
 * Generate payroll for all active employees
 */
export const generateBulkPayroll = async (month, year, generatedBy) => {
    const employees = await Employee.find({ status: 'Active' });

    const results = {
        success: [],
        failed: []
    };

    for (const employee of employees) {
        try {
            const payroll = await generateEmployeePayroll(employee._id, month, year, generatedBy);
            results.success.push({
                employeeId: employee._id,
                employeeName: `${employee.firstName} ${employee.lastName}`,
                payrollId: payroll._id
            });
        } catch (error) {
            results.failed.push({
                employeeId: employee._id,
                employeeName: `${employee.firstName} ${employee.lastName}`,
                error: error.message
            });
        }
    }

    return results;
};

/**
 * Lock payroll (final approval)
 */
export const lockPayroll = async (payrollId, userId) => {
    const payroll = await Payroll.findById(payrollId);

    if (!payroll) {
        throw new Error('Payroll not found');
    }

    if (payroll.status === 'Locked') {
        throw new Error('Payroll is already locked');
    }

    if (payroll.status !== 'Approved') {
        throw new Error('Only approved payroll can be locked');
    }

    payroll.status = 'Locked';
    payroll.lockedAt = new Date();
    await payroll.save();

    return payroll;
};

import Bonus from '../models/Bonus.js';
import Reimbursement from '../models/Reimbursement.js';
import Arrears from '../models/Arrears.js';
import Loan from '../models/Loan.js'; // Imported for markEnhancementsAsPaid
import { calculateCompliance } from './complianceService.js';
import { calculateLoanDeductions } from './loanService.js';

export const getPayrollEnhancements = async (employeeId, month, year, salaryStructure) => {
    // 1. Bonuses
    const bonuses = await Bonus.find({
        employee: employeeId,
        month,
        year,
        status: 'Approved' // Only approved and NOT pending/paid (wait, if paid, don't include?)
        // Actually typically we include them IN the payroll to mark them paid.
        // If status is 'Approved', we include it.
    });

    const totalBonus = bonuses.reduce((sum, b) => sum + b.amount, 0);

    // 2. Reimbursements (Approved but not Paid)
    // We need to check if reimbursements are linked to this month or just pending payment
    // Usually reimbursements are ad-hoc. Let's fetch all 'Approved' reimbursements that aren't paid.
    const reimbursements = await Reimbursement.find({
        employee: employeeId,
        status: 'Approved'
    });

    const totalReimbursement = reimbursements.reduce((sum, r) => sum + r.amount, 0);

    // 3. Arrears (Approved but not Paid)
    const arrearsList = await Arrears.find({
        employee: employeeId,
        status: 'Approved'
    });

    const totalArrears = arrearsList.reduce((sum, a) => sum + a.amount, 0);

    // 4. Loans
    const { totalDeduction: loanDeduction, loanDetails } = await calculateLoanDeductions(employeeId);

    // 5. Compliance
    // Calculate Gross for Compliance (Basic + HRA + Allowances + Bonus + Arrears)
    // Note: Reimbursements usually exempt or separate.
    const grossForCompliance =
        salaryStructure.basicSalary +
        salaryStructure.hra +
        salaryStructure.allowances +
        totalBonus +
        totalArrears;

    const compliance = await calculateCompliance(employeeId, month, year, {
        basicSalary: salaryStructure.basicSalary,
        grossSalary: grossForCompliance
    });

    return {
        additions: {
            bonus: totalBonus,
            reimbursement: totalReimbursement,
            arrears: totalArrears
        },
        deductions: {
            lnDeduction: loanDeduction,
            pf: compliance.pf,
            esi: compliance.esi,
            pt: compliance.pt,
            tds: compliance.tds
        },
        meta: {
            bonusIds: bonuses.map(b => b._id),
            reimbursementIds: reimbursements.map(r => r._id),
            arrearIds: arrearsList.map(a => a._id),
            loans: loanDetails
        }
    };
};

export const markEnhancementsAsPaid = async (payrollId, meta) => {
    // Mark bonuses as paid
    if (meta.bonusIds.length > 0) {
        await Bonus.updateMany(
            { _id: { $in: meta.bonusIds } },
            { $set: { status: 'Paid', paidDate: new Date() } }
        );
    }

    // Mark reimbursements as paid
    if (meta.reimbursementIds.length > 0) {
        await Reimbursement.updateMany(
            { _id: { $in: meta.reimbursementIds } },
            { $set: { status: 'Paid', paidDate: new Date() } }
        );
    }

    // Mark arrears as paid
    if (meta.arrearIds.length > 0) {
        await Arrears.updateMany(
            { _id: { $in: meta.arrearIds } },
            { $set: { status: 'Paid', paidInPayroll: payrollId, paidDate: new Date() } }
        );
    }

    // Update loan outstanding
    /*
    meta.loans: [{ loanId, amount }]
    */
    for (const l of meta.loans) {
        const loan = await Loan.findById(l.loanId);
        if (loan) {
            loan.outstandingAmount -= l.amount;
            loan.repaymentHistory.push({
                amount: l.amount,
                paymentDate: new Date(),
                type: 'EMI',
                payrollId: payrollId
            });

            if (loan.outstandingAmount <= 0) {
                loan.status = 'Closed';
                loan.outstandingAmount = 0; // Prevent negative
            }

            await loan.save();
        }
    }
};

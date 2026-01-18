import Loan from '../models/Loan.js';

export const calculateLoanDeductions = async (employeeId) => {
    // Find active loans
    const activeLoans = await Loan.find({
        employee: employeeId,
        status: { $in: ['Active', 'Disbursed'] } // Disbursed means it's active but maybe first installment pending
    });

    let totalDeduction = 0;
    const loanDetails = [];

    for (const loan of activeLoans) {
        // Check if loan is fully paid
        if (loan.outstandingAmount <= 0) continue;

        const emi = loan.emiAmount;

        // Don't deduct more than outstanding
        const deduction = Math.min(emi, loan.outstandingAmount);

        totalDeduction += deduction;
        loanDetails.push({
            loanId: loan._id,
            amount: deduction
        });
    }

    return {
        totalDeduction,
        loanDetails
    };
};

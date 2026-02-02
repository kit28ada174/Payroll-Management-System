import express from 'express';
const router = express.Router();
import Loan from '../models/Loan.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { sendNotification } from '../services/notificationService.js';

// @route   POST /api/loans/apply
// @desc    Apply for loan
// @access  Private
router.post('/apply', protect, async (req, res) => {
    try {
        console.log('Loan Application Request:', req.body); // DEBUG
        console.log('User Employee ID:', req.user.employeeId); // DEBUG

        const { loanType, principalAmount, interestRate, tenure, reason } = req.body;

        if (!req.user.employeeId) {
            console.error('Error: Employee ID missing for user', req.user._id); // DEBUG
            return res.status(400).json({
                success: false,
                message: 'Employee profile not found. Please contact HR to create your employee profile.'
            });
        }

        const loan = await Loan.create({
            employee: req.user.employeeId,
            loanType,
            principalAmount,
            interestRate: interestRate || 0,
            tenure,
            reason
        });

        await loan.populate('employee', 'firstName lastName email');

        await sendNotification(
            null,
            'New Loan Application',
            `${loan.employee.firstName} ${loan.employee.lastName} applied for ${loanType} loan of ₹${principalAmount}`,
            'Loan',
            'Medium',
            null,
            ['Admin', 'HR']
        );

        res.status(201).json({
            success: true,
            loan
        });
    } catch (error) {
        console.error('Loan Create Error:', error); // DEBUG
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// @route   GET /api/loans
// @desc    Get all loans
// @access  Private (Admin/HR/SuperAdmin)
router.get('/', protect, authorize('Admin', 'HR', 'SuperAdmin'), async (req, res) => {
    try {
        const { status, page = 1, limit = 20 } = req.query;

        const query = {};
        if (status) query.status = status;

        const loans = await Loan.find(query)
            .populate('employee', 'firstName lastName employeeId email department salary')
            .populate('approvedBy', 'email')
            .populate('verifiedBy', 'email')
            .sort({ createdAt: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit);

        const count = await Loan.countDocuments(query);

        res.json({
            success: true,
            loans,
            totalPages: Math.ceil(count / limit),
            currentPage: page,
            total: count
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// @route   GET /api/loans/my-loans
// @desc    Get employee loans
// @access  Private
router.get('/my-loans', protect, async (req, res) => {
    try {
        if (!req.user.employeeId) {
            return res.json({
                success: true,
                loans: []
            });
        }
        const loans = await Loan.getEmployeeLoans(req.user.employeeId);

        res.json({
            success: true,
            loans
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// @route   GET /api/loans/pending
// @desc    Get pending loans
// @access  Private (Admin/HR/SuperAdmin)
router.get('/pending', protect, authorize('Admin', 'HR', 'SuperAdmin'), async (req, res) => {
    try {
        const loans = await Loan.getPendingLoans();

        res.json({
            success: true,
            loans
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// @route   PUT /api/loans/:id/verify
// @desc    Verify loan (HR Recommendation)
// @access  Private (HR)
router.put('/:id/verify', protect, authorize('HR'), async (req, res) => {
    try {
        const loan = await Loan.findById(req.params.id);

        if (!loan) {
            return res.status(404).json({ success: false, message: 'Loan not found' });
        }

        if (loan.status !== 'Pending') {
            return res.status(400).json({ success: false, message: 'Loan is not in pending state' });
        }

        await loan.verify(req.user._id);
        await loan.populate('employee', 'firstName lastName email');

        await sendNotification(
            null, // Notify all Admins
            'Loan Verified by HR',
            `${loan.employee.firstName}'s loan application has been verified by HR and is ready for final approval.`,
            'Loan',
            'High',
            null,
            ['Admin']
        );

        res.json({ success: true, loan });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   PUT /api/loans/:id/approve
// @desc    Approve loan (Final Approval)
// @access  Private (Admin, SuperAdmin)
router.put('/:id/approve', protect, authorize('Admin', 'SuperAdmin'), async (req, res) => {
    try {
        const loan = await Loan.findById(req.params.id);

        if (!loan) {
            return res.status(404).json({
                success: false,
                message: 'Loan not found'
            });
        }

        // Limit Check
        // Admin can approve up to 50,000 amount AND 12 months tenure.
        // Above strictly requires Super Admin.
        if (req.user.role === 'Admin') {
            if (loan.principalAmount > 50000 || loan.tenure > 12) {
                return res.status(403).json({
                    success: false,
                    message: 'Admin can only approve loans up to ₹50,000 and 12 months tenure. Please escalate to Super Admin.'
                });
            }
        }

        // Optional: Enforce HR Verification before Approval
        // if (loan.verificationStatus !== 'Verified') {
        //     return res.status(400).json({ message: 'Loan must be verified by HR before approval' });
        // }

        await loan.approve(req.user._id);
        await loan.populate('employee', 'firstName lastName email');

        await sendNotification(
            loan.employee._id,
            'Loan Approved',
            `Your ${loan.loanType} loan of ₹${loan.principalAmount} has been approved. EMI: ₹${loan.emiAmount}/month`,
            'Loan',
            'High'
        );

        res.json({
            success: true,
            loan
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// @route   PUT /api/loans/:id/reject
// @desc    Reject loan
// @access  Private (Admin/HR/SuperAdmin)
router.put('/:id/reject', protect, authorize('Admin', 'HR', 'SuperAdmin'), async (req, res) => {
    try {
        const { reason } = req.body;

        if (!reason) {
            return res.status(400).json({
                success: false,
                message: 'Rejection reason is required'
            });
        }

        const loan = await Loan.findById(req.params.id);

        if (!loan) {
            return res.status(404).json({
                success: false,
                message: 'Loan not found'
            });
        }

        await loan.reject(reason, req.user._id);

        res.json({
            success: true,
            loan
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// @route   PUT /api/loans/:id/disburse
// @desc    Disburse loan
// @access  Private (Admin/SuperAdmin)
router.put('/:id/disburse', protect, authorize('Admin', 'SuperAdmin'), async (req, res) => {
    try {
        const loan = await Loan.findById(req.params.id);

        if (!loan) {
            return res.status(404).json({
                success: false,
                message: 'Loan not found'
            });
        }

        if (loan.status !== 'Approved') {
            return res.status(400).json({
                success: false,
                message: 'Only approved loans can be disbursed'
            });
        }

        await loan.disburse();
        await loan.populate('employee', 'firstName lastName email');

        await sendNotification(
            loan.employee._id,
            'Loan Disbursed',
            `Your ${loan.loanType} loan of ₹${loan.principalAmount} has been disbursed. EMI deduction starts next month.`,
            'Loan',
            'High'
        );

        res.json({
            success: true,
            loan
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// @route   GET /api/loans/:id/schedule
// @desc    Get repayment schedule
// @access  Private
router.get('/:id/schedule', protect, async (req, res) => {
    try {
        const loan = await Loan.findById(req.params.id);

        if (!loan) {
            return res.status(404).json({
                success: false,
                message: 'Loan not found'
            });
        }

        const schedule = loan.getRepaymentSchedule();

        res.json({
            success: true,
            schedule
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

export default router;

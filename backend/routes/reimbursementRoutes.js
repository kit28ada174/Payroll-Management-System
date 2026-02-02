import express from 'express';
const router = express.Router();
import Reimbursement from '../models/Reimbursement.js';
import Employee from '../models/Employee.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import uploadDocument from '../middleware/uploadMiddleware.js';
import { sendNotification } from '../services/notificationService.js';

// @route   POST /api/reimbursements
// @desc    Submit reimbursement claim
// @access  Private
router.post('/', protect, uploadDocument.array('attachments', 5), async (req, res) => {
    try {
        const { reimbursementType, amount, billDate, description } = req.body;
        let targetEmployeeId = req.user.employeeId;

        // Allow Admin/HR/SuperAdmin to create for others
        if ((req.user.role === 'Admin' || req.user.role === 'HR' || req.user.role === 'SuperAdmin') && req.body.employee) {
            // Check if employee exists by employeeId string (e.g., EMP001)
            const emp = await Employee.findOne({ employeeId: req.body.employee });
            if (!emp) {
                return res.status(404).json({
                    success: false,
                    message: `Employee with ID ${req.body.employee} not found`
                });
            }
            targetEmployeeId = emp._id;
        }

        const attachments = req.files ? req.files.map(file => ({
            fileName: file.filename,
            fileUrl: `/uploads/${file.filename}`,
            fileSize: file.size
        })) : [];

        const reimbursement = await Reimbursement.create({
            employee: targetEmployeeId,
            reimbursementType,
            amount,
            billDate,
            description,
            attachments
        });

        await reimbursement.populate('employee', 'firstName lastName email');

        // Send notification to HR/Admin (if employee created it) or Employee (if Admin created it)
        if (targetEmployeeId.toString() !== req.user.employeeId?.toString()) {
            await sendNotification(
                targetEmployeeId,
                'Reimbursement Granted',
                `A reimbursement of ₹${amount} for ${reimbursementType} has been created for you.`,
                'Reimbursement',
                'Medium'
            );
        } else {
            await sendNotification(
                null,
                'New Reimbursement Claim',
                `${reimbursement.employee.firstName} ${reimbursement.employee.lastName} submitted ${reimbursementType} claim of ₹${amount}`,
                'Reimbursement',
                'Medium',
                null,
                ['Admin', 'HR']
            );
        }

        res.status(201).json({
            success: true,
            reimbursement
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// @route   GET /api/reimbursements
// @desc    Get all reimbursements
// @access  Private (Admin/HR)
router.get('/', protect, authorize('Admin', 'HR', 'SuperAdmin'), async (req, res) => {
    try {
        const { status, reimbursementType, page = 1, limit = 20 } = req.query;

        const query = {};
        if (status) query.status = status;
        if (reimbursementType) query.reimbursementType = reimbursementType;

        const reimbursements = await Reimbursement.find(query)
            .populate('employee', 'firstName lastName employeeId email department')
            .populate('approvedBy', 'email')
            .sort({ createdAt: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit);

        const count = await Reimbursement.countDocuments(query);

        res.json({
            success: true,
            reimbursements,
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

// @route   GET /api/reimbursements/my-claims
// @desc    Get employee reimbursements
// @access  Private
router.get('/my-claims', protect, async (req, res) => {
    try {
        const { year } = req.query;
        const reimbursements = await Reimbursement.getEmployeeReimbursements(req.user.employeeId, year);

        res.json({
            success: true,
            reimbursements
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// @route   GET /api/reimbursements/pending
// @desc    Get pending reimbursements
// @access  Private (Admin/HR)
router.get('/pending', protect, authorize('Admin', 'HR', 'SuperAdmin'), async (req, res) => {
    try {
        const reimbursements = await Reimbursement.getPendingReimbursements();

        res.json({
            success: true,
            reimbursements
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// @route   PUT /api/reimbursements/:id/recommend
// @desc    Recommend reimbursement (HR)
// @access  Private (HR)
router.put('/:id/recommend', protect, authorize('HR', 'SuperAdmin'), async (req, res) => {
    try {
        const reimbursement = await Reimbursement.findById(req.params.id);

        if (!reimbursement) {
            return res.status(404).json({
                success: false,
                message: 'Reimbursement not found'
            });
        }

        if (reimbursement.status !== 'Pending') {
            return res.status(400).json({
                success: false,
                message: 'Reimbursement is not pending'
            });
        }

        reimbursement.status = 'Recommended';
        reimbursement.recommendedBy = req.user._id;
        reimbursement.recommendationDate = new Date();
        await reimbursement.save();

        await reimbursement.populate('employee', 'firstName lastName email');

        await sendNotification(
            null,
            'Reimbursement Recommended',
            `HR has recommended a reimbursement claim of ₹${reimbursement.amount} for ${reimbursement.employee.firstName}`,
            'Reimbursement',
            'High',
            null,
            ['Admin', 'SuperAdmin']
        );

        res.json({
            success: true,
            reimbursement
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// @route   PUT /api/reimbursements/:id/approve
// @desc    Approve reimbursement
// @access  Private (Admin/HR/SuperAdmin)
router.put('/:id/approve', protect, authorize('Admin', 'SuperAdmin'), async (req, res) => {
    try {
        const reimbursement = await Reimbursement.findById(req.params.id);

        if (!reimbursement) {
            return res.status(404).json({
                success: false,
                message: 'Reimbursement not found'
            });
        }

        // Limit Check
        // Admin can approve up to 10,000. Above that requires Super Admin.
        if (req.user.role === 'Admin' && reimbursement.amount > 10000) {
            return res.status(403).json({
                success: false,
                message: 'Admin can only approve reimbursements up to ₹10,000. Please escalate to Super Admin.'
            });
        }

        await reimbursement.approve(req.user._id);
        await reimbursement.populate('employee', 'firstName lastName email');

        await sendNotification(
            reimbursement.employee._id,
            'Reimbursement Approved',
            `Your ${reimbursement.reimbursementType} claim of ₹${reimbursement.amount} has been approved`,
            'Reimbursement',
            'High'
        );

        res.json({
            success: true,
            reimbursement
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// @route   PUT /api/reimbursements/:id/reject
// @desc    Reject reimbursement
// @access  Private (Admin/HR)
router.put('/:id/reject', protect, authorize('Admin', 'HR', 'SuperAdmin'), async (req, res) => {
    try {
        const { reason } = req.body;

        if (!reason) {
            return res.status(400).json({
                success: false,
                message: 'Rejection reason is required'
            });
        }

        const reimbursement = await Reimbursement.findById(req.params.id);

        if (!reimbursement) {
            return res.status(404).json({
                success: false,
                message: 'Reimbursement not found'
            });
        }

        await reimbursement.reject(reason, req.user._id);
        await reimbursement.populate('employee', 'firstName lastName email');

        await sendNotification(
            reimbursement.employee._id,
            'Reimbursement Rejected',
            `Your ${reimbursement.reimbursementType} claim has been rejected. Reason: ${reason}`,
            'Reimbursement',
            'Medium'
        );

        res.json({
            success: true,
            reimbursement
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// @route   DELETE /api/reimbursements/:id
// @desc    Delete reimbursement
// @access  Private
router.delete('/:id', protect, async (req, res) => {
    try {
        const reimbursement = await Reimbursement.findById(req.params.id);

        if (!reimbursement) {
            return res.status(404).json({
                success: false,
                message: 'Reimbursement not found'
            });
        }

        // Only allow deletion if pending and by the employee who created it
        if (reimbursement.status !== 'Pending' || reimbursement.employee.toString() !== req.user.employeeId.toString()) {
            return res.status(403).json({
                success: false,
                message: 'Cannot delete this reimbursement'
            });
        }

        await reimbursement.deleteOne();

        res.json({
            success: true,
            message: 'Reimbursement deleted successfully'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

export default router;

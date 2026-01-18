import express from 'express';
const router = express.Router();
import SalaryRevision from '../models/SalaryRevision.js';
import Arrears from '../models/Arrears.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { sendNotification } from '../services/notificationService.js';

// @route   POST /api/revisions
// @desc    Create salary revision
// @access  Private (Admin/HR)
router.post('/', protect, authorize('Admin', 'HR'), async (req, res) => {
    try {
        const { employee, oldSalary, newSalary, effectiveFrom, reason, description } = req.body;

        const revision = await SalaryRevision.create({
            employee,
            oldSalary,
            newSalary,
            effectiveFrom,
            reason,
            description
        });

        await revision.populate('employee', 'firstName lastName email');

        await sendNotification(
            employee,
            'Salary Revision Initiated',
            `A salary revision has been initiated for you. New salary: ₹${newSalary}`,
            'Salary',
            'High'
        );

        res.status(201).json({
            success: true,
            revision
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// @route   GET /api/revisions
// @desc    Get all revisions
// @access  Private (Admin/HR)
router.get('/', protect, authorize('Admin', 'HR'), async (req, res) => {
    try {
        const { status, page = 1, limit = 20 } = req.query;

        const query = {};
        if (status) query.status = status;

        const revisions = await SalaryRevision.find(query)
            .populate('employee', 'firstName lastName employeeId email department salary')
            .populate('approvedBy', 'email')
            .sort({ createdAt: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit);

        const count = await SalaryRevision.countDocuments(query);

        res.json({
            success: true,
            revisions,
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

// @route   GET /api/revisions/pending
// @desc    Get pending revisions
// @access  Private (Admin)
router.get('/pending', protect, authorize('Admin'), async (req, res) => {
    try {
        const revisions = await SalaryRevision.getPendingRevisions();

        res.json({
            success: true,
            revisions
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// @route   PUT /api/revisions/:id/approve
// @desc    Approve revision
// @access  Private (Admin)
router.put('/:id/approve', protect, authorize('Admin'), async (req, res) => {
    try {
        const revision = await SalaryRevision.findById(req.params.id);

        if (!revision) {
            return res.status(404).json({
                success: false,
                message: 'Revision not found'
            });
        }

        await revision.approve(req.user._id);
        await revision.populate('employee', 'firstName lastName email');

        await sendNotification(
            revision.employee._id,
            'Salary Revision Approved',
            `Your salary revision has been approved. New salary: ₹${revision.newSalary} effective from ${new Date(revision.effectiveFrom).toLocaleDateString()}`,
            'Salary',
            'High'
        );

        res.json({
            success: true,
            revision
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// @route   PUT /api/revisions/:id/reject
// @desc    Reject revision
// @access  Private (Admin/HR)
router.put('/:id/reject', protect, authorize('Admin', 'HR'), async (req, res) => {
    try {
        const { reason } = req.body;

        if (!reason) {
            return res.status(400).json({
                success: false,
                message: 'Rejection reason is required'
            });
        }

        const revision = await SalaryRevision.findById(req.params.id);

        if (!revision) {
            return res.status(404).json({
                success: false,
                message: 'Revision not found'
            });
        }

        await revision.reject(reason, req.user._id);

        res.json({
            success: true,
            revision
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// @route   PUT /api/revisions/:id/implement
// @desc    Implement revision
// @access  Private (Admin)
router.put('/:id/implement', protect, authorize('Admin'), async (req, res) => {
    try {
        const revision = await SalaryRevision.findById(req.params.id);

        if (!revision) {
            return res.status(404).json({
                success: false,
                message: 'Revision not found'
            });
        }

        if (revision.status !== 'Approved') {
            return res.status(400).json({
                success: false,
                message: 'Only approved revisions can be implemented'
            });
        }

        await revision.implement();

        // Create arrears if applicable
        const arrears = await Arrears.createFromRevision(revision);

        await revision.populate('employee', 'firstName lastName email');

        await sendNotification(
            revision.employee._id,
            'Salary Revision Implemented',
            `Your salary revision has been implemented. ${arrears ? `Arrears of ₹${arrears.amount} will be paid in next payroll.` : ''}`,
            'Salary',
            'High'
        );

        res.json({
            success: true,
            revision,
            arrears
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

export default router;

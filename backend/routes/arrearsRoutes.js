import express from 'express';
const router = express.Router();
import Arrears from '../models/Arrears.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { sendNotification } from '../services/notificationService.js';

// @route   POST /api/arrears
// @desc    Create arrears
// @access  Private (Admin/HR)
router.post('/', protect, authorize('Admin', 'HR'), async (req, res) => {
    try {
        const { employee, arrearType, amount, fromMonth, fromYear, toMonth, toYear, reason, description } = req.body;

        const arrears = await Arrears.create({
            employee,
            arrearType,
            amount,
            fromMonth,
            fromYear,
            toMonth,
            toYear,
            reason,
            description
        });

        await arrears.populate('employee', 'firstName lastName email');

        await sendNotification(
            employee,
            'Arrears Created',
            `Arrears of ₹${amount} for ${arrearType} has been created for period ${fromMonth}/${fromYear} to ${toMonth}/${toYear}`,
            'Arrears',
            'Medium'
        );

        res.status(201).json({
            success: true,
            arrears
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// @route   GET /api/arrears
// @desc    Get all arrears
// @access  Private (Admin/HR)
router.get('/', protect, authorize('Admin', 'HR'), async (req, res) => {
    try {
        const { status, page = 1, limit = 20 } = req.query;

        const query = {};
        if (status) query.status = status;

        const arrears = await Arrears.find(query)
            .populate('employee', 'firstName lastName employeeId email department')
            .populate('approvedBy', 'email')
            .populate('relatedRevision')
            .sort({ createdAt: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit);

        const count = await Arrears.countDocuments(query);

        res.json({
            success: true,
            arrears,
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

// @route   GET /api/arrears/employee/:id
// @desc    Get employee arrears
// @access  Private
router.get('/employee/:id', protect, async (req, res) => {
    try {
        const arrears = await Arrears.getEmployeeArrears(req.params.id);

        res.json({
            success: true,
            arrears
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// @route   PUT /api/arrears/:id/approve
// @desc    Approve arrears
// @access  Private (Admin)
router.put('/:id/approve', protect, authorize('Admin'), async (req, res) => {
    try {
        const arrears = await Arrears.findById(req.params.id);

        if (!arrears) {
            return res.status(404).json({
                success: false,
                message: 'Arrears not found'
            });
        }

        await arrears.approve(req.user._id);
        await arrears.populate('employee', 'firstName lastName email');

        await sendNotification(
            arrears.employee._id,
            'Arrears Approved',
            `Your arrears of ₹${arrears.amount} has been approved and will be paid in next payroll`,
            'Arrears',
            'High'
        );

        res.json({
            success: true,
            arrears
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// @route   DELETE /api/arrears/:id
// @desc    Delete arrears
// @access  Private (Admin)
router.delete('/:id', protect, authorize('Admin'), async (req, res) => {
    try {
        const arrears = await Arrears.findById(req.params.id);

        if (!arrears) {
            return res.status(404).json({
                success: false,
                message: 'Arrears not found'
            });
        }

        if (arrears.status === 'Paid') {
            return res.status(400).json({
                success: false,
                message: 'Cannot delete paid arrears'
            });
        }

        await arrears.deleteOne();

        res.json({
            success: true,
            message: 'Arrears deleted successfully'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// @route   GET /api/arrears/pending
// @desc    Get pending arrears
// @access  Private (Admin/HR)
router.get('/pending', protect, authorize('Admin', 'HR'), async (req, res) => {
    try {
        const arrears = await Arrears.getPendingArrears();

        res.json({
            success: true,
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

import express from 'express';
const router = express.Router();
import Bonus from '../models/Bonus.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { sendNotification } from '../services/notificationService.js';

// @route   POST /api/bonuses
// @desc    Create bonus
// @access  Private (Admin/HR/SuperAdmin)
router.post('/', protect, authorize('Admin', 'HR', 'SuperAdmin'), async (req, res) => {
    try {
        const { employee, bonusType, amount, month, year, reason, description } = req.body;

        const bonus = await Bonus.create({
            employee,
            bonusType,
            amount,
            month,
            year,
            reason,
            description
        });

        await bonus.populate('employee', 'firstName lastName email');

        // Send notification to employee
        await sendNotification(
            employee,
            'Bonus Announced',
            `You have been awarded a ${bonusType} bonus of ₹${amount} for ${month}/${year}`,
            'Bonus',
            'Medium'
        );

        res.status(201).json({
            success: true,
            bonus
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// @route   GET /api/bonuses
// @desc    Get all bonuses
// @access  Private (Admin/HR/SuperAdmin)
router.get('/', protect, authorize('Admin', 'HR', 'SuperAdmin'), async (req, res) => {
    try {
        const { status, bonusType, month, year, page = 1, limit = 20 } = req.query;

        const query = {};
        if (status) query.status = status;
        if (bonusType) query.bonusType = bonusType;
        if (month) query.month = parseInt(month);
        if (year) query.year = parseInt(year);

        const bonuses = await Bonus.find(query)
            .populate('employee', 'firstName lastName employeeId email department')
            .populate('approvedBy', 'email')
            .sort({ createdAt: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit);

        const count = await Bonus.countDocuments(query);

        res.json({
            success: true,
            bonuses,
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

// @route   GET /api/bonuses/my-bonuses
// @desc    Get employee bonuses
// @access  Private
router.get('/my-bonuses', protect, async (req, res) => {
    try {
        const { year } = req.query;
        const bonuses = await Bonus.getEmployeeBonuses(req.user.employeeId, year);

        res.json({
            success: true,
            bonuses
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// @route   PUT /api/bonuses/:id/approve
// @desc    Approve bonus
// @access  Private (Admin/HR/SuperAdmin)
router.put('/:id/approve', protect, authorize('Admin', 'SuperAdmin'), async (req, res) => {
    try {
        const bonus = await Bonus.findById(req.params.id);

        if (!bonus) {
            return res.status(404).json({
                success: false,
                message: 'Bonus not found'
            });
        }

        // Limit Check
        // Admin can approve up to 20,000. Above that requires Super Admin.
        if (req.user.role === 'Admin' && bonus.amount > 20000) {
            return res.status(403).json({
                success: false,
                message: 'Admin can only approve bonuses up to ₹20,000. Please escalate to Super Admin.'
            });
        }

        await bonus.approve(req.user._id);
        await bonus.populate('employee', 'firstName lastName email');

        await sendNotification(
            bonus.employee._id,
            'Bonus Approved',
            `Your ${bonus.bonusType} bonus of ₹${bonus.amount} has been approved`,
            'Bonus',
            'High'
        );

        res.json({
            success: true,
            bonus
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// @route   PUT /api/bonuses/:id/reject
// @desc    Reject bonus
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

        const bonus = await Bonus.findById(req.params.id);
        if (!bonus) {
            return res.status(404).json({
                success: false,
                message: 'Bonus not found'
            });
        }

        await bonus.reject(reason, req.user._id);

        res.json({
            success: true,
            bonus
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// @route   DELETE /api/bonuses/:id
// @desc    Delete bonus
// @access  Private (Admin/SuperAdmin)
router.delete('/:id', protect, authorize('Admin', 'SuperAdmin'), async (req, res) => {
    try {
        const bonus = await Bonus.findById(req.params.id);

        if (!bonus) {
            return res.status(404).json({
                success: false,
                message: 'Bonus not found'
            });
        }

        if (bonus.status === 'Paid') {
            return res.status(400).json({
                success: false,
                message: 'Cannot delete paid bonus'
            });
        }

        await bonus.deleteOne();

        res.json({
            success: true,
            message: 'Bonus deleted successfully'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

export default router;

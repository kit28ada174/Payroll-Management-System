import express from 'express';
import { body, query } from 'express-validator';
import Leave from '../models/Leave.js';
import LeaveBalance from '../models/LeaveBalance.js';
import Employee from '../models/Employee.js';
import Attendance from '../models/Attendance.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validationMiddleware.js';

const router = express.Router();

// @route   POST /api/leaves/apply
// @desc    Apply for leave
// @access  Private (Employee)
router.post('/apply',
    protect,
    [
        body('leaveType').isIn(['Casual', 'Sick', 'Earned', 'Maternity', 'Paternity', 'Unpaid', 'Compensatory']),
        body('startDate').isISO8601().withMessage('Valid start date is required'),
        body('endDate').isISO8601().withMessage('Valid end date is required'),
        body('reason').notEmpty().withMessage('Reason is required')
    ],
    validate,
    async (req, res) => {
        try {
            const { leaveType, startDate, endDate, reason, isEmergency, contactDuringLeave, handoverTo, documents } = req.body;

            const employee = await Employee.findOne({ user: req.user._id });
            if (!employee) {
                return res.status(404).json({ message: 'Employee profile not found' });
            }

            // Validate dates
            const start = new Date(startDate);
            const end = new Date(endDate);

            if (start > end) {
                return res.status(400).json({ message: 'End date must be after start date' });
            }

            // Create leave application
            const leave = new Leave({
                employee: employee._id,
                leaveType,
                startDate: start,
                endDate: end,
                reason,
                isEmergency,
                contactDuringLeave,
                handoverTo,
                documents
            });

            // Calculate working days
            const days = leave.calculateWorkingDays();
            leave.days = days;

            // Check leave balance (except for unpaid leave)
            if (leaveType !== 'Unpaid') {
                const currentYear = new Date().getFullYear();
                let leaveBalance = await LeaveBalance.findOne({
                    employee: employee._id,
                    year: currentYear
                });

                // Create leave balance if doesn't exist
                if (!leaveBalance) {
                    leaveBalance = new LeaveBalance({
                        employee: employee._id,
                        year: currentYear
                    });
                    await leaveBalance.save();
                }

                // Check if sufficient balance
                if (!leaveBalance.hasSufficientBalance(leaveType, days)) {
                    return res.status(400).json({
                        message: `Insufficient ${leaveType} leave balance. Available: ${leaveBalance[leaveType.toLowerCase()].available} days, Requested: ${days} days`
                    });
                }
            }

            await leave.save();

            res.status(201).json({
                message: 'Leave application submitted successfully',
                leave
            });
        } catch (error) {
            console.error('Apply leave error:', error);
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    }
);

// @route   GET /api/leaves/my-leaves
// @desc    Get employee's leave history
// @access  Private (Employee)
router.get('/my-leaves',
    protect,
    async (req, res) => {
        try {
            const employee = await Employee.findOne({ user: req.user._id });
            if (!employee) {
                return res.status(404).json({ message: 'Employee profile not found' });
            }

            const leaves = await Leave.find({ employee: employee._id })
                .populate('approvedBy', 'email')
                .populate('handoverTo', 'firstName lastName')
                .sort({ createdAt: -1 });

            res.status(200).json({ leaves });
        } catch (error) {
            console.error('Get my leaves error:', error);
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    }
);

// @route   GET /api/leaves/pending
// @desc    Get pending leave approvals
// @access  Private (HR, Admin, Manager, SuperAdmin)
router.get('/pending',
    protect,
    authorize('Admin', 'HR', 'SuperAdmin'),
    async (req, res) => {
        try {
            const leaves = await Leave.find({ status: 'Pending' })
                .populate({
                    path: 'employee',
                    populate: { path: 'user', select: 'email role' } // Select role to help filter on frontend
                })
                .populate('handoverTo', 'firstName lastName')
                .sort({ createdAt: 1 });

            res.status(200).json({ leaves, count: leaves.length });
        } catch (error) {
            console.error('Get pending leaves error:', error);
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    }
);

// @route   PUT /api/leaves/:id/approve
// @desc    Approve leave
// @access  Private (HR, Admin, Manager, SuperAdmin)
router.put('/:id/approve',
    protect,
    authorize('Admin', 'HR', 'SuperAdmin'),
    [
        body('comment').optional().isString()
    ],
    validate,
    async (req, res) => {
        try {
            const { id } = req.params;
            const { comment } = req.body;

            const leave = await Leave.findById(id).populate({
                path: 'employee',
                populate: { path: 'user', select: 'role' }
            });
            if (!leave) {
                return res.status(404).json({ message: 'Leave application not found' });
            }

            if (leave.status !== 'Pending') {
                return res.status(400).json({ message: 'Leave has already been processed' });
            }

            // Super Admin Approval Logic (Enforce SuperAdmin for Admin leaves)
            if (leave.employee.user.role === 'Admin' && req.user.role !== 'SuperAdmin') {
                return res.status(403).json({ message: 'Only Super Admin can approve Admin leaves' });
            }

            // Update leave balance
            if (leave.leaveType !== 'Unpaid') {
                const currentYear = new Date().getFullYear();
                const leaveBalance = await LeaveBalance.findOne({
                    employee: leave.employee._id,
                    year: currentYear
                });

                if (leaveBalance) {
                    leaveBalance.deductLeave(leave.leaveType, leave.days);
                    await leaveBalance.save();
                }
            }

            // Mark attendance as "On Leave" for the leave period
            const current = new Date(leave.startDate);
            const end = new Date(leave.endDate);

            while (current <= end) {
                const dayOfWeek = current.getDay();
                // Skip Sundays
                if (dayOfWeek !== 0) {
                    await Attendance.findOneAndUpdate(
                        {
                            employee: leave.employee._id,
                            date: new Date(current)
                        },
                        {
                            employee: leave.employee._id,
                            date: new Date(current),
                            status: 'On Leave'
                        },
                        { upsert: true, new: true }
                    );
                }
                current.setDate(current.getDate() + 1);
            }

            leave.status = 'Approved';
            leave.approvedBy = req.user._id;
            leave.approvedAt = new Date();

            if (comment) {
                leave.comments.push({
                    user: req.user._id,
                    comment
                });
            }

            await leave.save();

            res.status(200).json({
                message: 'Leave approved successfully',
                leave
            });
        } catch (error) {
            console.error('Approve leave error:', error);
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    }
);

// @route   PUT /api/leaves/:id/reject
// @desc    Reject leave
// @access  Private (HR, Admin, Manager, SuperAdmin)
router.put('/:id/reject',
    protect,
    authorize('Admin', 'HR', 'SuperAdmin'),
    [
        body('rejectedReason').notEmpty().withMessage('Rejection reason is required')
    ],
    validate,
    async (req, res) => {
        try {
            const { id } = req.params;
            const { rejectedReason } = req.body;

            const leave = await Leave.findById(id).populate({
                path: 'employee',
                populate: { path: 'user', select: 'role' }
            });
            if (!leave) {
                return res.status(404).json({ message: 'Leave application not found' });
            }

            if (leave.status !== 'Pending') {
                return res.status(400).json({ message: 'Leave has already been processed' });
            }

            // Super Admin Rejection Logic (Enforce SuperAdmin for Admin leaves)
            if (leave.employee.user.role === 'Admin' && req.user.role !== 'SuperAdmin') {
                return res.status(403).json({ message: 'Only Super Admin can reject Admin leaves' });
            }

            leave.status = 'Rejected';
            leave.rejectedReason = rejectedReason;
            leave.approvedBy = req.user._id;
            leave.approvedAt = new Date();

            leave.comments.push({
                user: req.user._id,
                comment: rejectedReason
            });

            await leave.save();

            res.status(200).json({
                message: 'Leave rejected',
                leave
            });
        } catch (error) {
            console.error('Reject leave error:', error);
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    }
);

// @route   DELETE /api/leaves/:id
// @desc    Cancel leave
// @access  Private (Employee - own leaves only)
router.delete('/:id',
    protect,
    async (req, res) => {
        try {
            const { id } = req.params;

            const employee = await Employee.findOne({ user: req.user._id });
            const leave = await Leave.findById(id);

            if (!leave) {
                return res.status(404).json({ message: 'Leave application not found' });
            }

            // Check if employee owns this leave or is admin/HR/SuperAdmin
            if (leave.employee.toString() !== employee._id.toString() &&
                !['Admin', 'HR', 'SuperAdmin'].includes(req.user.role)) {
                return res.status(403).json({ message: 'Not authorized to cancel this leave' });
            }

            if (leave.status === 'Approved') {
                // Restore leave balance if already approved
                if (leave.leaveType !== 'Unpaid') {
                    const currentYear = new Date().getFullYear();
                    const leaveBalance = await LeaveBalance.findOne({
                        employee: leave.employee,
                        year: currentYear
                    });

                    if (leaveBalance) {
                        leaveBalance.addLeave(leave.leaveType, leave.days);
                        await leaveBalance.save();
                    }
                }

                // Remove "On Leave" attendance records
                await Attendance.deleteMany({
                    employee: leave.employee,
                    date: { $gte: leave.startDate, $lte: leave.endDate },
                    status: 'On Leave'
                });
            }

            leave.status = 'Cancelled';
            await leave.save();

            res.status(200).json({ message: 'Leave cancelled successfully' });
        } catch (error) {
            console.error('Cancel leave error:', error);
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    }
);

// @route   GET /api/leaves/my-balance
// @desc    Get current employee's leave balance
// @access  Private (Employee)
router.get('/my-balance',
    protect,
    async (req, res) => {
        try {
            const employee = await Employee.findOne({ user: req.user._id });
            if (!employee) {
                return res.status(404).json({ message: 'Employee profile not found' });
            }

            const year = parseInt(req.query.year) || new Date().getFullYear();

            let leaveBalance = await LeaveBalance.findOne({
                employee: employee._id,
                year
            });

            // Create if doesn't exist
            if (!leaveBalance) {
                leaveBalance = new LeaveBalance({
                    employee: employee._id,
                    year
                });
                await leaveBalance.save();
            }

            res.status(200).json({ leaveBalance });
        } catch (error) {
            console.error('Get my balance error:', error);
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    }
);

// @route   GET /api/leaves/balance/:employeeId
// @desc    Get leave balance
// @access  Private
router.get('/balance/:employeeId',
    protect,
    async (req, res) => {
        try {
            const { employeeId } = req.params;
            const year = parseInt(req.query.year) || new Date().getFullYear();

            // Check authorization
            // If user is Admin, HR, or SuperAdmin, they can view any balance without needing an employee profile
            if (['Admin', 'HR', 'SuperAdmin'].includes(req.user.role)) {
                // Allowed
            } else {
                // For regular employees, ensure they are viewing their own balance
                const requestingEmployee = await Employee.findOne({ user: req.user._id });
                if (!requestingEmployee || employeeId !== requestingEmployee._id.toString()) {
                    return res.status(403).json({ message: 'Not authorized' });
                }
            }

            let leaveBalance = await LeaveBalance.findOne({
                employee: employeeId,
                year
            });

            // Create if doesn't exist
            if (!leaveBalance) {
                leaveBalance = new LeaveBalance({
                    employee: employeeId,
                    year
                });
                await leaveBalance.save();
            }

            res.status(200).json({ leaveBalance });
        } catch (error) {
            console.error('Get leave balance error:', error);
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    }
);

// @route   GET /api/leaves/calendar
// @desc    Get team leave calendar
// @access  Private
router.get('/calendar',
    protect,
    async (req, res) => {
        try {
            const { month, year } = req.query;
            const monthNum = parseInt(month) || new Date().getMonth() + 1;
            const yearNum = parseInt(year) || new Date().getFullYear();

            const startDate = new Date(yearNum, monthNum - 1, 1);
            const endDate = new Date(yearNum, monthNum, 0, 23, 59, 59);

            // Base query for date range
            const query = {
                $or: [
                    { startDate: { $gte: startDate, $lte: endDate } },
                    { endDate: { $gte: startDate, $lte: endDate } },
                    { startDate: { $lte: startDate }, endDate: { $gte: endDate } }
                ]
            };

            // If NOT Admin/HR/SuperAdmin, only show Approved leaves
            if (!['Admin', 'HR', 'SuperAdmin'].includes(req.user.role)) {
                query.status = 'Approved';
            }

            const leaves = await Leave.find(query).populate('employee', 'firstName lastName department');

            res.status(200).json({ leaves });
        } catch (error) {
            console.error('Get leave calendar error:', error);
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    }
);

// @route   GET /api/leaves/analytics
// @desc    Get leave analytics
// @access  Private (HR, Admin, SuperAdmin)
router.get('/analytics',
    protect,
    authorize('Admin', 'HR', 'SuperAdmin'),
    async (req, res) => {
        try {
            const { year } = req.query;
            const yearNum = parseInt(year) || new Date().getFullYear();

            const startDate = new Date(yearNum, 0, 1);
            const endDate = new Date(yearNum, 11, 31, 23, 59, 59);

            const leaves = await Leave.find({
                createdAt: { $gte: startDate, $lte: endDate }
            });

            const analytics = {
                totalApplications: leaves.length,
                statusBreakdown: {
                    pending: leaves.filter(l => l.status === 'Pending').length,
                    approved: leaves.filter(l => l.status === 'Approved').length,
                    rejected: leaves.filter(l => l.status === 'Rejected').length,
                    cancelled: leaves.filter(l => l.status === 'Cancelled').length
                },
                typeBreakdown: {
                    casual: leaves.filter(l => l.leaveType === 'Casual').length,
                    sick: leaves.filter(l => l.leaveType === 'Sick').length,
                    earned: leaves.filter(l => l.leaveType === 'Earned').length,
                    maternity: leaves.filter(l => l.leaveType === 'Maternity').length,
                    paternity: leaves.filter(l => l.leaveType === 'Paternity').length,
                    unpaid: leaves.filter(l => l.leaveType === 'Unpaid').length
                },
                totalDaysApproved: leaves
                    .filter(l => l.status === 'Approved')
                    .reduce((sum, l) => sum + l.days, 0)
            };

            res.status(200).json({ analytics });
        } catch (error) {
            console.error('Get leave analytics error:', error);
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    }
);

// @route   POST /api/leaves/:id/comment
// @desc    Add comment to leave
// @access  Private
router.post('/:id/comment',
    protect,
    [
        body('comment').notEmpty().withMessage('Comment is required')
    ],
    validate,
    async (req, res) => {
        try {
            const { id } = req.params;
            const { comment } = req.body;

            const leave = await Leave.findById(id);
            if (!leave) {
                return res.status(404).json({ message: 'Leave application not found' });
            }

            leave.comments.push({
                user: req.user._id,
                comment
            });

            await leave.save();

            res.status(200).json({
                message: 'Comment added successfully',
                leave
            });
        } catch (error) {
            console.error('Add comment error:', error);
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    }
);

export default router;

import express from 'express';
import { body, query } from 'express-validator';
import Attendance from '../models/Attendance.js';
import Employee from '../models/Employee.js';
import Leave from '../models/Leave.js';
import Shift from '../models/Shift.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validationMiddleware.js';

const router = express.Router();

// @route   POST /api/attendance/clock-in
// @desc    Clock in for attendance
// @access  Private (Employee)
router.post('/clock-in', protect, async (req, res) => {
    try {
        console.log('Clock-in request received for user:', req.user._id); // DEBUG
        const employee = await Employee.findOne({ user: req.user._id });
        if (!employee) {
            console.log('Employee profile not found for user:', req.user._id);
            return res.status(404).json({ message: 'Employee profile not found' });
        }

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        // Check if already clocked in
        const existingAttendance = await Attendance.findOne({
            employee: employee._id,
            date: { $gte: today }
        });

        if (existingAttendance) {
            console.log('Already clocked in:', existingAttendance._id);
            return res.status(400).json({ message: 'Already clocked in for today' });
        }

        // Get active shift
        let shift = null;
        let status = 'Present';

        try {
            if (employee.shift) {
                shift = await Shift.findOne({ _id: employee.shift });
            }
        } catch (err) {
            console.error('Error finding shift:', err);
            // Continue without shift
        }

        const now = new Date();

        // Simple logic: If late by more than 15 mins
        if (shift) {
            try {
                const [shiftHour, shiftMin] = shift.startTime.split(':');
                const shiftTime = new Date();
                shiftTime.setHours(parseInt(shiftHour), parseInt(shiftMin), 0);
                const lateThreshold = new Date(shiftTime.getTime() + 15 * 60000); // 15 mins buffer

                if (now > lateThreshold) {
                    status = 'Late';
                }
            } catch (e) {
                console.error('Error calculating late status:', e);
            }
        }

        const attendance = await Attendance.create({
            employee: employee._id,
            date: now,
            clockIn: {
                time: now,
                location: {
                    latitude: req.body.latitude || 0,
                    longitude: req.body.longitude || 0,
                    address: req.body.address || 'Office'
                }
            },
            status,
            shift: employee.shift
        });

        console.log('Attendance created:', attendance._id);
        res.status(201).json({ success: true, attendance });
    } catch (error) {
        console.error('Clock in error:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

// @route   POST /api/attendance/clock-out
// @desc    Clock out for attendance
// @access  Private (Employee)
router.post('/clock-out', protect, async (req, res) => {
    try {
        const employee = await Employee.findOne({ user: req.user._id });
        if (!employee) {
            return res.status(404).json({ message: 'Employee profile not found' });
        }

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const attendance = await Attendance.findOne({
            employee: employee._id,
            date: { $gte: today }
        });

        if (!attendance) {
            return res.status(400).json({ message: 'No attendance record found for today' });
        }

        if (attendance.clockOut && attendance.clockOut.time) {
            return res.status(400).json({ message: 'Already clocked out' });
        }

        const now = new Date();
        attendance.clockOut = {
            time: now,
            location: {
                latitude: req.body.latitude,
                longitude: req.body.longitude,
                address: req.body.address || 'Office'
            }
        };

        // Calculate work hours
        const clockInTime = new Date(attendance.clockIn.time);
        const diffMs = now - clockInTime;
        const diffHrs = diffMs / (1000 * 60 * 60);
        attendance.workHours = parseFloat(diffHrs.toFixed(2));

        // Calculate overtime (assuming 9 hour shift)
        if (diffHrs > 9) {
            attendance.overtimeHours = parseFloat((diffHrs - 9).toFixed(2));
        }

        // Half day logic (less than 4 hours)
        if (diffHrs < 4) {
            attendance.status = 'Half Day';
        }

        await attendance.save();

        res.json({ success: true, attendance });
    } catch (error) {
        console.error('Clock out error:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

// @route   GET /api/attendance/employee/:id
// @desc    Get employee attendance (HR/Admin/SuperAdmin)
// @access  Private (HR, Admin, SuperAdmin)
router.get('/employee/:id',
    protect,
    authorize('Admin', 'HR', 'SuperAdmin'),
    async (req, res) => {
        try {
            const { id } = req.params;
            const { month, year } = req.query;

            const monthNum = parseInt(month) || new Date().getMonth() + 1;
            const yearNum = parseInt(year) || new Date().getFullYear();

            const startDate = new Date(yearNum, monthNum - 1, 1);
            const endDate = new Date(yearNum, monthNum, 0, 23, 59, 59);

            const attendance = await Attendance.find({
                employee: id,
                date: { $gte: startDate, $lte: endDate }
            }).populate('shift employee').sort({ date: -1 });

            res.status(200).json({ attendance });
        } catch (error) {
            console.error('Get employee attendance error:', error);
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    }
);

// @route   GET /api/attendance/report
// @desc    Get attendance report with filters
// @access  Private (HR, Admin, SuperAdmin)
router.get('/report',
    protect,
    authorize('Admin', 'HR', 'SuperAdmin'),
    async (req, res) => {
        try {
            const { startDate, endDate, department, status } = req.query;

            const query = {};

            if (startDate && endDate) {
                const start = new Date(startDate);
                const end = new Date(endDate);
                end.setDate(end.getDate() + 1); // Move to next day
                end.setHours(0, 0, 0, 0); // Start of next day

                query.date = {
                    $gte: start,
                    $lt: end
                };
            }

            if (status) {
                query.status = status;
            }

            let attendance = await Attendance.find(query)
                .populate({
                    path: 'employee',
                    populate: { path: 'user' }
                })
                .populate('shift')
                .sort({ date: -1 });

            // Filter by department if specified
            if (department) {
                attendance = attendance.filter(a => a.employee?.department === department);
            }

            res.status(200).json({ attendance, count: attendance.length });
        } catch (error) {
            console.error('Get attendance report error:', error);
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    }
);

// @route   PUT /api/attendance/:id
// @desc    Regularize attendance (HR/Admin/SuperAdmin)
// @access  Private (HR, Admin, SuperAdmin)
router.put('/:id',
    protect,
    authorize('Admin', 'HR', 'SuperAdmin'),
    [
        body('status').optional().isIn(['Present', 'Absent', 'Half Day', 'Late', 'On Leave']),
        body('regularizationReason').notEmpty().withMessage('Reason is required')
    ],
    validate,
    async (req, res) => {
        try {
            const { id } = req.params;
            const { status, regularizationReason, workHours, overtimeHours } = req.body;

            const attendance = await Attendance.findById(id);
            if (!attendance) {
                return res.status(404).json({ message: 'Attendance record not found' });
            }

            if (status) attendance.status = status;
            if (workHours !== undefined) attendance.workHours = workHours;
            if (overtimeHours !== undefined) attendance.overtimeHours = overtimeHours;

            attendance.regularizedBy = req.user._id;
            attendance.regularizedAt = new Date();
            attendance.regularizationReason = regularizationReason;

            await attendance.save();

            res.status(200).json({
                message: 'Attendance regularized successfully',
                attendance
            });
        } catch (error) {
            console.error('Regularize attendance error:', error);
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    }
);

// @route   GET /api/attendance/analytics
// @desc    Get attendance analytics
// @access  Private (HR, Admin, SuperAdmin)
router.get('/analytics',
    protect,
    authorize('Admin', 'HR', 'SuperAdmin'),
    async (req, res) => {
        try {
            const { month, year } = req.query;
            const monthNum = parseInt(month) || new Date().getMonth() + 1;
            const yearNum = parseInt(year) || new Date().getFullYear();

            const startDate = new Date(yearNum, monthNum - 1, 1);
            const endDate = new Date(yearNum, monthNum, 0, 23, 59, 59);

            const attendance = await Attendance.find({
                date: { $gte: startDate, $lte: endDate }
            }).populate('employee');

            // Calculate analytics
            const analytics = {
                totalRecords: attendance.length,
                statusBreakdown: {
                    present: attendance.filter(a => a.status === 'Present').length,
                    absent: attendance.filter(a => a.status === 'Absent').length,
                    late: attendance.filter(a => a.status === 'Late').length,
                    halfDay: attendance.filter(a => a.status === 'Half Day').length,
                    onLeave: attendance.filter(a => a.status === 'On Leave').length
                },
                totalWorkHours: attendance.reduce((sum, a) => sum + (a.workHours || 0), 0),
                totalOvertimeHours: attendance.reduce((sum, a) => sum + (a.overtimeHours || 0), 0),
                averageWorkHours: attendance.length > 0
                    ? (attendance.reduce((sum, a) => sum + (a.workHours || 0), 0) / attendance.length).toFixed(2)
                    : 0
            };

            res.status(200).json({ analytics });
        } catch (error) {
            console.error('Get analytics error:', error);
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    }
);

// @route   GET /api/attendance/stats/today
// @desc    Get today's attendance statistics (Admin/HR/SuperAdmin)
// @access  Private (Admin, HR, SuperAdmin)
router.get('/stats/today',
    protect,
    authorize('Admin', 'HR', 'SuperAdmin'),
    async (req, res) => {
        try {
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const tomorrow = new Date(today);
            tomorrow.setDate(today.getDate() + 1);

            // 1. Get Total Active Employees
            const totalEmployees = await Employee.countDocuments({ status: 'Active' });

            // 2. Get Today's Attendance Records
            const attendanceRecords = await Attendance.find({
                date: { $gte: today, $lt: tomorrow }
            });

            // 3. Get Today's Approved Leaves
            const leaveRecords = await Leave.find({
                status: 'Approved',
                startDate: { $lte: today },
                endDate: { $gte: today }
            });

            // Calculate Counts
            const present = attendanceRecords.filter(a => a.status === 'Present').length;
            const late = attendanceRecords.filter(a => a.status === 'Late').length;
            const halfDay = attendanceRecords.filter(a => a.status === 'Half Day').length;

            // "On Leave" count from both Attendance (if marked) and Leave records
            // We use a Set of employee IDs to avoid double counting if system generated an attendance record for leave
            const onLeaveIds = new Set();
            attendanceRecords.filter(a => a.status === 'On Leave').forEach(a => onLeaveIds.add(a.employee.toString()));
            leaveRecords.forEach(l => onLeaveIds.add(l.employee.toString()));
            const onLeave = onLeaveIds.size;

            // Calculate Absent
            // Note: This is an approximation. Real-time 'Absent' is anyone not clocked in yet who isn't on leave.
            // But strict 'Absent' usually means the day is over and they didn't show up.
            // For a dashboard, "Not Yet In" might be better, but user asked for "Absent".
            // We'll return it as the remainder, but maybe label it "Absent / Not Yet In" in UI if needed.
            // For now, adhering to user request "Absent".
            const accountedFor = present + late + halfDay + onLeave;
            const absent = Math.max(0, totalEmployees - accountedFor);

            res.status(200).json({
                totalEmployees,
                present,
                late,
                halfDay,
                onLeave,
                absent
            });

        } catch (error) {
            console.error('Get daily stats error:', error);
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    }
);

// @route   GET /api/attendance/today-status
// @desc    Get today's attendance status
// @access  Private (Employee)
router.get('/today-status',
    protect,
    async (req, res) => {
        try {
            const employee = await Employee.findOne({ user: req.user._id });
            if (!employee) {
                return res.status(404).json({ message: 'Employee profile not found' });
            }

            const today = new Date();
            today.setHours(0, 0, 0, 0);

            const attendance = await Attendance.findOne({
                employee: employee._id,
                date: { $gte: today }
            }).populate('shift');

            res.status(200).json({
                attendance,
                isClockedIn: !!attendance?.clockIn?.time,
                isClockedOut: !!attendance?.clockOut?.time
            });
        } catch (error) {
            console.error('Get today status error:', error);
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    }
);

// @route   GET /api/attendance/my-attendance
// @desc    Get employee's own attendance history
// @access  Private (Employee)
router.get('/my-attendance',
    protect,
    async (req, res) => {
        try {
            const employee = await Employee.findOne({ user: req.user._id });
            if (!employee) {
                return res.status(404).json({ message: 'Employee profile not found' });
            }

            const { month, year } = req.query;
            const monthNum = parseInt(month) || new Date().getMonth() + 1;
            const yearNum = parseInt(year) || new Date().getFullYear();

            const startDate = new Date(yearNum, monthNum - 1, 1);
            const endDate = new Date(yearNum, monthNum, 0, 23, 59, 59);

            const attendance = await Attendance.find({
                employee: employee._id,
                date: { $gte: startDate, $lte: endDate }
            }).sort({ date: -1 });

            // Calculate summary
            const summary = {
                present: attendance.filter(a => a.status === 'Present').length,
                late: attendance.filter(a => a.status === 'Late').length,
                absent: attendance.filter(a => a.status === 'Absent').length,
                halfDay: attendance.filter(a => a.status === 'Half Day').length,
                totalWorkHours: attendance.reduce((acc, curr) => acc + (curr.workHours || 0), 0)
            };

            res.status(200).json({ attendance, summary });
        } catch (error) {
            console.error('Get my attendance error:', error);
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    }
);

export default router;

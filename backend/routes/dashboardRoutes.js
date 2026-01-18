import express from 'express';
import Employee from '../models/Employee.js';
import Payroll from '../models/Payroll.js';
import SalaryStructure from '../models/SalaryStructure.js';
import User from '../models/User.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

// @route   GET /api/dashboard/admin
// @desc    Get admin dashboard statistics
// @access  Private/Admin/SuperAdmin
router.get('/admin', protect, authorize('Admin', 'SuperAdmin'), async (req, res) => {
    try {
        // Total employees
        const totalEmployees = await Employee.countDocuments({ status: 'Active' });

        // Departments count
        const departments = await Employee.aggregate([
            { $match: { status: 'Active' } },
            { $group: { _id: '$department', count: { $sum: 1 } } }
        ]);

        // Current month payroll total
        const currentDate = new Date();
        const currentMonth = currentDate.getMonth() + 1;
        const currentYear = currentDate.getFullYear();

        const monthlyPayroll = await Payroll.aggregate([
            {
                $match: {
                    month: currentMonth,
                    year: currentYear,
                    status: { $in: ['Approved', 'Locked'] }
                }
            },
            {
                $group: {
                    _id: null,
                    total: { $sum: '$netSalary' },
                    count: { $sum: 1 }
                }
            }
        ]);

        // Payroll trends (last 6 months)
        const sixMonthsAgo = new Date();
        sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

        const payrollTrends = await Payroll.aggregate([
            {
                $match: {
                    status: { $in: ['Approved', 'Locked'] },
                    createdAt: { $gte: sixMonthsAgo }
                }
            },
            {
                $group: {
                    _id: { month: '$month', year: '$year' },
                    total: { $sum: '$netSalary' },
                    count: { $sum: 1 }
                }
            },
            { $sort: { '_id.year': 1, '_id.month': 1 } }
        ]);

        // Total users by role
        const usersByRole = await User.aggregate([
            { $group: { _id: '$role', count: { $sum: 1 } } }
        ]);

        res.json({
            totalEmployees,
            departments,
            monthlyPayroll: monthlyPayroll[0] || { total: 0, count: 0 },
            payrollTrends,
            usersByRole
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @route   GET /api/dashboard/hr
// @desc    Get HR dashboard statistics
// @access  Private/HR/Admin/SuperAdmin
router.get('/hr', protect, authorize('HR', 'Admin', 'SuperAdmin'), async (req, res) => {
    try {
        // Active employees
        const activeEmployees = await Employee.countDocuments({ status: 'Active' });

        // Pending payrolls
        const pendingPayrolls = await Payroll.countDocuments({ status: 'Pending' });

        // Employees without salary structure
        const employeesWithSalary = await SalaryStructure.distinct('employee', { isActive: true });
        const employeesWithoutSalary = await Employee.countDocuments({
            _id: { $nin: employeesWithSalary },
            status: 'Active'
        });

        // Department-wise employee count
        const departmentStats = await Employee.aggregate([
            { $match: { status: 'Active' } },
            {
                $group: {
                    _id: '$department',
                    count: { $sum: 1 },
                    avgSalary: { $avg: '$basicSalary' }
                }
            },
            { $sort: { count: -1 } }
        ]);

        // Recent employees (last 30 days)
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        const recentEmployees = await Employee.countDocuments({
            createdAt: { $gte: thirtyDaysAgo }
        });

        res.json({
            activeEmployees,
            pendingPayrolls,
            employeesWithoutSalary,
            departmentStats,
            recentEmployees
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @route   GET /api/dashboard/employee/:id
// @desc    Get employee personal dashboard
// @access  Private/Employee
router.get('/employee/:id', protect, async (req, res) => {
    try {
        // Verify authorization
        if (req.user.role === 'Employee') {
            const employee = await Employee.findOne({ user: req.user._id });
            if (!employee || employee._id.toString() !== req.params.id) {
                return res.status(403).json({ message: 'Not authorized' });
            }
        }

        // Get employee details
        const employee = await Employee.findById(req.params.id);
        if (!employee) {
            return res.status(404).json({ message: 'Employee not found' });
        }

        // Get current salary structure
        const salaryStructure = await SalaryStructure.findOne({
            employee: req.params.id,
            isActive: true
        });

        // Get recent payrolls (last 6 months)
        const recentPayrolls = await Payroll.find({
            employee: req.params.id
        })
            .sort({ year: -1, month: -1 })
            .limit(6);

        // Calculate YTD earnings
        const currentYear = new Date().getFullYear();
        const ytdPayrolls = await Payroll.aggregate([
            {
                $match: {
                    employee: employee._id,
                    year: currentYear,
                    status: { $in: ['Approved', 'Locked'] }
                }
            },
            {
                $group: {
                    _id: null,
                    totalGross: { $sum: '$grossSalary' },
                    totalDeductions: { $sum: '$totalDeductions' },
                    totalNet: { $sum: '$netSalary' }
                }
            }
        ]);

        res.json({
            employee,
            salaryStructure,
            recentPayrolls,
            ytdEarnings: ytdPayrolls[0] || { totalGross: 0, totalDeductions: 0, totalNet: 0 }
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

export default router;

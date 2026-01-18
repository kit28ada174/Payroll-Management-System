import express from 'express';
import Payroll from '../models/Payroll.js';
import Employee from '../models/Employee.js';
import AuditLog from '../models/AuditLog.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { validate, payrollValidation } from '../middleware/validator.js';
import { generateEmployeePayroll, generateBulkPayroll, lockPayroll } from '../services/payrollService.js';
import { generatePayslipPDF } from '../services/pdfService.js';
import { markEnhancementsAsPaid } from '../services/payrollEnhancementService.js';
import fs from 'fs';

const router = express.Router();

// @route   POST /api/payroll/generate
// @desc    Generate payroll for month/year
// @access  Private/HR/Admin/SuperAdmin
router.post('/generate', protect, authorize('Admin', 'HR', 'SuperAdmin'), validate(payrollValidation), async (req, res) => {
    try {
        const { month, year, employeeIds } = req.body;

        let results;

        if (employeeIds && employeeIds.length > 0) {
            // Generate for specific employees
            results = { success: [], failed: [] };

            for (const empId of employeeIds) {
                try {
                    const payroll = await generateEmployeePayroll(empId, month, year, req.user._id);
                    const employee = await Employee.findById(empId);
                    results.success.push({
                        employeeId: empId,
                        employeeName: `${employee.firstName} ${employee.lastName}`,
                        payrollId: payroll._id
                    });
                } catch (error) {
                    const employee = await Employee.findById(empId);
                    results.failed.push({
                        employeeId: empId,
                        employeeName: employee ? `${employee.firstName} ${employee.lastName}` : 'Unknown',
                        error: error.message
                    });
                }
            }
        } else {
            // Generate for all active employees
            results = await generateBulkPayroll(month, year, req.user._id);
        }

        // Create audit log
        await AuditLog.create({
            action: 'CREATE',
            entity: 'Payroll',
            performedBy: req.user._id,
            description: `Payroll generated for ${month}/${year}. Success: ${results.success.length}, Failed: ${results.failed.length}`
        });

        res.status(201).json({
            message: 'Payroll generation completed',
            results
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @route   GET /api/payroll
// @desc    Get payroll records with filters
// @access  Private
router.get('/', protect, async (req, res) => {
    try {
        const { page = 1, limit = 10, month, year, status, employeeId } = req.query;

        // Build query
        const query = {};

        if (month) query.month = parseInt(month);
        if (year) query.year = parseInt(year);
        if (status) query.status = status;
        if (employeeId) query.employee = employeeId;

        // If employee role, only show their payroll
        if (req.user.role === 'Employee') {
            const employee = await Employee.findOne({ user: req.user._id });
            if (employee) {
                query.employee = employee._id;
            }
        }

        const payrolls = await Payroll.find(query)
            .populate('employee', 'firstName lastName employeeId department')
            .populate('generatedBy', 'email')
            .populate('approvedBy', 'email')
            .limit(limit * 1)
            .skip((page - 1) * limit)
            .sort({ year: -1, month: -1, createdAt: -1 });

        const count = await Payroll.countDocuments(query);

        res.json({
            payrolls,
            totalPages: Math.ceil(count / limit),
            currentPage: page,
            total: count
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @route   GET /api/payroll/:id
// @desc    Get payroll by ID
// @access  Private
router.get('/:id', protect, async (req, res) => {
    try {
        const payroll = await Payroll.findById(req.params.id)
            .populate('employee', 'firstName lastName employeeId department designation')
            .populate('salaryStructure')
            .populate('generatedBy', 'email')
            .populate('approvedBy', 'email');

        if (!payroll) {
            return res.status(404).json({ message: 'Payroll not found' });
        }

        // If employee role, check authorization
        if (req.user.role === 'Employee') {
            const employee = await Employee.findOne({ user: req.user._id });
            if (!employee || payroll.employee._id.toString() !== employee._id.toString()) {
                return res.status(403).json({ message: 'Not authorized to view this payroll' });
            }
        }

        res.json(payroll);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @route   PUT /api/payroll/:id/approve
// @desc    Approve payroll
// @access  Private/HR/Admin/SuperAdmin
router.put('/:id/approve', protect, authorize('Admin', 'HR', 'SuperAdmin'), async (req, res) => {
    try {
        const payroll = await Payroll.findById(req.params.id);

        if (!payroll) {
            return res.status(404).json({ message: 'Payroll not found' });
        }

        if (payroll.status === 'Locked') {
            return res.status(400).json({ message: 'Cannot approve locked payroll' });
        }



        // ... (in approve route)

        payroll.status = 'Approved';
        payroll.approvedBy = req.user._id;
        payroll.approvedAt = new Date();
        await payroll.save();

        // Mark enhanced components as paid
        await markEnhancementsAsPaid(payroll._id, {
            bonusIds: payroll.bonuses,
            reimbursementIds: payroll.reimbursements,
            arrearIds: payroll.arrearsList,
            loans: payroll.loans.map(l => ({ loanId: l.loan, amount: l.amount }))
        });

        // Create audit log
        await AuditLog.create({
            action: 'APPROVE',
            entity: 'Payroll',
            entityId: payroll._id,
            performedBy: req.user._id,
            description: `Payroll approved for ${payroll.month}/${payroll.year}`
        });

        res.json(payroll);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @route   PUT /api/payroll/:id/lock
// @desc    Lock payroll (final)
// @access  Private/Admin/SuperAdmin
router.put('/:id/lock', protect, authorize('Admin', 'SuperAdmin'), async (req, res) => {
    try {
        const payroll = await lockPayroll(req.params.id, req.user._id);

        // Create audit log
        await AuditLog.create({
            action: 'LOCK',
            entity: 'Payroll',
            entityId: payroll._id,
            performedBy: req.user._id,
            description: `Payroll locked for ${payroll.month}/${payroll.year}`
        });

        res.json(payroll);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

// @route   GET /api/payroll/:id/payslip
// @desc    Download payslip PDF
// @access  Private
router.get('/:id/payslip', protect, async (req, res) => {
    try {
        const payroll = await Payroll.findById(req.params.id)
            .populate('employee', 'firstName lastName employeeId department designation');

        if (!payroll) {
            return res.status(404).json({ message: 'Payroll not found' });
        }

        // If employee role, check authorization
        if (req.user.role === 'Employee') {
            const employee = await Employee.findOne({ user: req.user._id });
            if (!employee || payroll.employee._id.toString() !== employee._id.toString()) {
                return res.status(403).json({ message: 'Not authorized to download this payslip' });
            }
        }

        // Generate PDF
        const pdfPath = await generatePayslipPDF(payroll, payroll.employee);

        // Send file
        res.download(pdfPath, (err) => {
            if (err) {
                console.error('Error sending file:', err);
            }
            // Delete temp file after sending
            fs.unlinkSync(pdfPath);
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

export default router;

import express from 'express';
import SalaryStructure from '../models/SalaryStructure.js';
import Employee from '../models/Employee.js';
import AuditLog from '../models/AuditLog.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { validate, salaryValidation } from '../middleware/validator.js';
import { calculateIncomeTax } from '../services/payrollService.js';

const router = express.Router();

// @route   GET /api/salary/:employeeId
// @desc    Get active salary structure for employee
// @access  Private
router.get('/:employeeId', protect, async (req, res) => {
    try {
        const salaryStructure = await SalaryStructure.findOne({
            employee: req.params.employeeId,
            isActive: true
        }).populate('employee', 'firstName lastName employeeId department');

        if (!salaryStructure) {
            return res.status(404).json({ message: 'No active salary structure found' });
        }

        res.json(salaryStructure);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @route   GET /api/salary/:employeeId/history
// @desc    Get salary revision history
// @access  Private
router.get('/:employeeId/history', protect, async (req, res) => {
    try {
        const salaryHistory = await SalaryStructure.find({
            employee: req.params.employeeId
        })
            .sort({ effectiveFrom: -1 })
            .populate('employee', 'firstName lastName employeeId');

        res.json(salaryHistory);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @route   POST /api/salary
// @desc    Create or update salary structure
// @access  Private/HR/Admin/SuperAdmin
router.post('/', protect, authorize('Admin', 'HR', 'SuperAdmin'), validate(salaryValidation), async (req, res) => {
    try {
        const { employee, basicSalary, hra, allowances, bonus, providentFund, professionalTax, otherDeductions } = req.body;

        // Check if employee exists
        const employeeExists = await Employee.findById(employee);
        if (!employeeExists) {
            return res.status(404).json({ message: 'Employee not found' });
        }

        // Calculate annual salary for tax calculation
        const annualGross = (basicSalary + (hra || 0) + (allowances || 0) + (bonus || 0)) * 12;
        const incomeTax = calculateIncomeTax(annualGross);

        // Deactivate previous salary structures
        await SalaryStructure.updateMany(
            { employee, isActive: true },
            { isActive: false }
        );

        // Create new salary structure
        const salaryStructure = await SalaryStructure.create({
            employee,
            basicSalary,
            hra: hra || 0,
            allowances: allowances || 0,
            bonus: bonus || 0,
            providentFund: providentFund || 0,
            professionalTax: professionalTax || 0,
            incomeTax,
            otherDeductions: otherDeductions || 0,
            effectiveFrom: new Date(),
            isActive: true
        });

        // Create audit log
        await AuditLog.create({
            action: 'CREATE',
            entity: 'SalaryStructure',
            entityId: salaryStructure._id,
            performedBy: req.user._id,
            changes: req.body,
            description: `Salary structure created for employee ${employeeExists.firstName} ${employeeExists.lastName}`
        });

        const populatedSalary = await SalaryStructure.findById(salaryStructure._id)
            .populate('employee', 'firstName lastName employeeId department');

        res.status(201).json(populatedSalary);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @route   PUT /api/salary/:id
// @desc    Update salary structure
// @access  Private/HR/Admin/SuperAdmin
router.put('/:id', protect, authorize('Admin', 'HR', 'SuperAdmin'), async (req, res) => {
    try {
        const salaryStructure = await SalaryStructure.findById(req.params.id);

        if (!salaryStructure) {
            return res.status(404).json({ message: 'Salary structure not found' });
        }

        // Recalculate income tax if salary components changed
        const { basicSalary, hra, allowances, bonus } = req.body;
        if (basicSalary || hra || allowances || bonus) {
            const annualGross = (
                (basicSalary || salaryStructure.basicSalary) +
                (hra || salaryStructure.hra) +
                (allowances || salaryStructure.allowances) +
                (bonus || salaryStructure.bonus)
            ) * 12;
            req.body.incomeTax = calculateIncomeTax(annualGross);
        }

        const updatedSalary = await SalaryStructure.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        ).populate('employee', 'firstName lastName employeeId department');

        // Create audit log
        await AuditLog.create({
            action: 'UPDATE',
            entity: 'SalaryStructure',
            entityId: updatedSalary._id,
            performedBy: req.user._id,
            changes: req.body,
            description: `Salary structure updated`
        });

        res.json(updatedSalary);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

export default router;

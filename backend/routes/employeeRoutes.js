import express from 'express';
import Employee from '../models/Employee.js';
import User from '../models/User.js';
import AuditLog from '../models/AuditLog.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { validate, employeeValidation } from '../middleware/validator.js';

const router = express.Router();

// @route   GET /api/employees
// @desc    Get all employees with pagination, search, and filter
// @access  Private/HR/Admin/SuperAdmin
router.get('/', protect, authorize('Admin', 'HR', 'SuperAdmin'), async (req, res) => {
    try {
        const { page = 1, limit = 10, search = '', department = '', status = '' } = req.query;

        // Build query
        const query = {};

        if (search) {
            query.$or = [
                { firstName: { $regex: search, $options: 'i' } },
                { lastName: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } },
                { employeeId: { $regex: search, $options: 'i' } }
            ];
        }

        if (department) {
            query.department = department;
        }

        if (status) {
            query.status = status;
        }

        // Execute query with pagination
        const employees = await Employee.find(query)
            .populate('user', 'email role')
            .limit(limit * 1)
            .skip((page - 1) * limit)
            .sort({ createdAt: -1 });

        const count = await Employee.countDocuments(query);

        res.json({
            employees,
            totalPages: Math.ceil(count / limit),
            currentPage: page,
            total: count
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @route   GET /api/employees/:id
// @desc    Get employee by ID
// @access  Private
router.get('/:id', protect, async (req, res) => {
    try {
        const employee = await Employee.findById(req.params.id).populate('user', 'email role');

        if (!employee) {
            return res.status(404).json({ message: 'Employee not found' });
        }

        res.json(employee);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @route   POST /api/employees
// @desc    Create new employee
// @access  Private/HR/Admin/SuperAdmin
router.post('/', protect, authorize('Admin', 'HR', 'SuperAdmin'), validate(employeeValidation), async (req, res) => {
    try {
        const { email, password, ...employeeData } = req.body;

        // Check if user already exists
        const userExists = await User.findOne({ email });
        if (userExists) {
            return res.status(400).json({ message: 'User with this email already exists' });
        }

        // Generate employee ID
        const count = await Employee.countDocuments();
        const employeeId = `EMP${String(count + 1).padStart(4, '0')}`;

        // Create user account
        const user = await User.create({
            email,
            password: password || 'Employee@123',
            role: 'Employee'
        });

        // Create employee
        const employee = await Employee.create({
            ...employeeData,
            employeeId,
            email,
            user: user._id
        });

        // Create audit log
        await AuditLog.create({
            action: 'CREATE',
            entity: 'Employee',
            entityId: employee._id,
            performedBy: req.user._id,
            description: `Employee ${employee.firstName} ${employee.lastName} created`
        });

        res.status(201).json(employee);
    } catch (error) {
        if (error.code === 11000) {
            return res.status(400).json({ message: 'Email already exists' });
        }
        res.status(500).json({ message: error.message });
    }
});

// @route   PUT /api/employees/:id
// @desc    Update employee
// @access  Private/HR/Admin/SuperAdmin
router.put('/:id', protect, authorize('Admin', 'HR', 'Employee', 'SuperAdmin'), async (req, res) => {
    try {
        const employee = await Employee.findById(req.params.id);

        if (!employee) {
            return res.status(404).json({ message: 'Employee not found' });
        }

        // If employee role, can only update own profile
        if (req.user.role === 'Employee') {
            const empRecord = await Employee.findOne({ user: req.user._id });
            if (!empRecord || empRecord._id.toString() !== req.params.id) {
                return res.status(403).json({ message: 'Not authorized to update this employee' });
            }
        }

        const updatedEmployee = await Employee.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );

        // Create audit log
        await AuditLog.create({
            action: 'UPDATE',
            entity: 'Employee',
            entityId: updatedEmployee._id,
            performedBy: req.user._id,
            changes: req.body,
            description: `Employee ${updatedEmployee.firstName} ${updatedEmployee.lastName} updated`
        });

        res.json(updatedEmployee);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @route   DELETE /api/employees/:id
// @desc    Delete employee
// @access  Private/Admin/SuperAdmin
router.delete('/:id', protect, authorize('Admin', 'SuperAdmin'), async (req, res) => {
    try {
        const employee = await Employee.findById(req.params.id);

        if (!employee) {
            return res.status(404).json({ message: 'Employee not found' });
        }

        // Delete associated user
        await User.findByIdAndDelete(employee.user);

        // Delete employee
        await Employee.findByIdAndDelete(req.params.id);

        // Create audit log
        await AuditLog.create({
            action: 'DELETE',
            entity: 'Employee',
            entityId: employee._id,
            performedBy: req.user._id,
            description: `Employee ${employee.firstName} ${employee.lastName} deleted`
        });

        res.json({ message: 'Employee deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

export default router;

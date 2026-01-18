import express from 'express';
import { body } from 'express-validator';
import Shift from '../models/Shift.js';
import Employee from '../models/Employee.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validationMiddleware.js';

const router = express.Router();

// @route   POST /api/shifts
// @desc    Create a new shift
// @access  Private (Admin, HR, SuperAdmin)
router.post('/',
    protect,
    authorize('Admin', 'HR', 'SuperAdmin'),
    [
        body('name').notEmpty().withMessage('Shift name is required'),
        body('type').isIn(['Day', 'Night', 'Rotational', 'Flexible']),
        body('startTime.hours').isInt({ min: 0, max: 23 }),
        body('startTime.minutes').isInt({ min: 0, max: 59 }),
        body('endTime.hours').isInt({ min: 0, max: 23 }),
        body('endTime.minutes').isInt({ min: 0, max: 59 }),
        body('workHours').isFloat({ min: 1, max: 24 })
    ],
    validate,
    async (req, res) => {
        try {
            const shift = new Shift(req.body);
            await shift.save();

            res.status(201).json({
                message: 'Shift created successfully',
                shift
            });
        } catch (error) {
            if (error.code === 11000) {
                return res.status(400).json({ message: 'Shift name already exists' });
            }
            console.error('Create shift error:', error);
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    }
);

// @route   GET /api/shifts
// @desc    Get all shifts
// @access  Private
router.get('/',
    protect,
    async (req, res) => {
        try {
            const shifts = await Shift.find({ isActive: true }).sort({ name: 1 });
            res.status(200).json({ shifts });
        } catch (error) {
            console.error('Get shifts error:', error);
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    }
);

// @route   GET /api/shifts/:id
// @desc    Get shift by ID
// @access  Private
router.get('/:id',
    protect,
    async (req, res) => {
        try {
            const shift = await Shift.findById(req.params.id);

            if (!shift) {
                return res.status(404).json({ message: 'Shift not found' });
            }

            res.status(200).json({ shift });
        } catch (error) {
            console.error('Get shift error:', error);
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    }
);

// @route   PUT /api/shifts/:id
// @desc    Update shift
// @access  Private (Admin, HR, SuperAdmin)
router.put('/:id',
    protect,
    authorize('Admin', 'HR', 'SuperAdmin'),
    async (req, res) => {
        try {
            const shift = await Shift.findByIdAndUpdate(
                req.params.id,
                req.body,
                { new: true, runValidators: true }
            );

            if (!shift) {
                return res.status(404).json({ message: 'Shift not found' });
            }

            res.status(200).json({
                message: 'Shift updated successfully',
                shift
            });
        } catch (error) {
            console.error('Update shift error:', error);
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    }
);

// @route   DELETE /api/shifts/:id
// @desc    Delete shift (soft delete)
// @access  Private (Admin, SuperAdmin)
router.delete('/:id',
    protect,
    authorize('Admin', 'SuperAdmin'),
    async (req, res) => {
        try {
            const shift = await Shift.findById(req.params.id);

            if (!shift) {
                return res.status(404).json({ message: 'Shift not found' });
            }

            // Check if any employees are assigned to this shift
            const employeesWithShift = await Employee.countDocuments({ shift: shift._id });

            if (employeesWithShift > 0) {
                return res.status(400).json({
                    message: `Cannot delete shift. ${employeesWithShift} employee(s) are assigned to this shift.`
                });
            }

            shift.isActive = false;
            await shift.save();

            res.status(200).json({ message: 'Shift deleted successfully' });
        } catch (error) {
            console.error('Delete shift error:', error);
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    }
);

// @route   POST /api/shifts/assign
// @desc    Assign shift to employee
// @access  Private (Admin, HR, SuperAdmin)
router.post('/assign',
    protect,
    authorize('Admin', 'HR', 'SuperAdmin'),
    [
        body('employeeId').notEmpty().withMessage('Employee ID is required'),
        body('shiftId').notEmpty().withMessage('Shift ID is required')
    ],
    validate,
    async (req, res) => {
        try {
            const { employeeId, shiftId } = req.body;

            const employee = await Employee.findById(employeeId);
            if (!employee) {
                return res.status(404).json({ message: 'Employee not found' });
            }

            const shift = await Shift.findById(shiftId);
            if (!shift) {
                return res.status(404).json({ message: 'Shift not found' });
            }

            employee.shift = shiftId;
            await employee.save();

            res.status(200).json({
                message: 'Shift assigned successfully',
                employee
            });
        } catch (error) {
            console.error('Assign shift error:', error);
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    }
);

export default router;

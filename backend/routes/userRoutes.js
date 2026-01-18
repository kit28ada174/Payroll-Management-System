import express from 'express';
import User from '../models/User.js';
import Employee from '../models/Employee.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

// @route   GET /api/users
// @desc    Get all users (SuperAdmin only)
// @access  Private (SuperAdmin)
router.get('/',
    protect,
    authorize('SuperAdmin'),
    async (req, res) => {
        console.log('GET /api/users requested by:', req.user._id);
        try {
            const users = await User.find().select('-password').sort({ createdAt: -1 });

            // Enrich with employee details where available
            const enrichedUsers = await Promise.all(users.map(async (user) => {
                const employee = await Employee.findOne({ user: user._id }).select('firstName lastName employeeId department designation');
                return {
                    ...user.toObject(),
                    employeeDetails: employee || null
                };
            }));

            res.json(enrichedUsers);
        } catch (error) {
            console.error('Error in GET /api/users:', error);
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    });

// @route   PUT /api/users/:id
// @desc    Update user details (email, password) (SuperAdmin only)
// @access  Private (SuperAdmin)
router.put('/:id',
    protect,
    authorize('SuperAdmin'),
    async (req, res) => {
        try {
            const { email, password } = req.body;
            const user = await User.findById(req.params.id);

            if (!user) {
                return res.status(404).json({ message: 'User not found' });
            }

            // Update Email
            if (email) {
                // Check if email is already taken by another user
                const emailExists = await User.findOne({ email });
                if (emailExists && emailExists._id.toString() !== user._id.toString()) {
                    return res.status(400).json({ message: 'Email already exists' });
                }
                user.email = email;
            }

            // Update Password (hashed by pre-save hook)
            if (password) {
                user.password = password;
            }

            await user.save();

            res.json({ message: 'User updated successfully', user });
        } catch (error) {
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    });

// @route   PUT /api/users/:id/role
// @desc    Update user role (SuperAdmin only)
// @access  Private (SuperAdmin)
router.put('/:id/role',
    protect,
    authorize('SuperAdmin'),
    async (req, res) => {
        try {
            const { role } = req.body;
            const user = await User.findById(req.params.id);

            if (!user) {
                return res.status(404).json({ message: 'User not found' });
            }

            // Prevent SuperAdmin from modifying other SuperAdmins (optional safety)
            if (user.role === 'SuperAdmin' && req.user._id.toString() !== user._id.toString()) {
                return res.status(403).json({ message: 'Cannot modify other Super Admin accounts' });
            }

            user.role = role;
            await user.save();

            res.json({ message: 'User role updated', user });
        } catch (error) {
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    });

// @route   DELETE /api/users/:id
// @desc    Delete user (SuperAdmin only)
// @access  Private (SuperAdmin)
router.delete('/:id',
    protect,
    authorize('SuperAdmin'),
    async (req, res) => {
        try {
            const user = await User.findById(req.params.id);

            if (!user) {
                return res.status(404).json({ message: 'User not found' });
            }

            if (user.role === 'SuperAdmin') {
                return res.status(403).json({ message: 'Cannot delete Super Admin account' });
            }

            // Delete associated employee record if exists
            await Employee.findOneAndDelete({ user: user._id });
            await User.findByIdAndDelete(req.params.id);

            res.json({ message: 'User deleted successfully' });
        } catch (error) {
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    });

export default router;

import express from 'express';
import { body, query } from 'express-validator';
import Announcement from '../models/Announcement.js';
import User from '../models/User.js';
import Employee from '../models/Employee.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validationMiddleware.js';
import { notifyNewAnnouncement } from '../services/notificationService.js';

const router = express.Router();

// @route   POST /api/announcements
// @desc    Create announcement
// @access  Private (Admin, HR, SuperAdmin)
router.post('/',
    protect,
    authorize('Admin', 'HR', 'SuperAdmin'),
    [
        body('title').notEmpty().withMessage('Title is required'),
        body('content').notEmpty().withMessage('Content is required'),
        body('priority').optional().isIn(['Low', 'Medium', 'High', 'Urgent']),
        body('type').optional().isIn(['General', 'Policy', 'Event', 'Holiday', 'System Maintenance', 'Emergency', 'HR', 'Urgent', 'Maintenance'])
    ],
    validate,
    async (req, res) => {
        try {
            const { title, content, targetRoles, targetDepartments, priority, type, expiryDate, isPinned, attachments } = req.body;

            const announcement = new Announcement({
                title,
                content,
                author: req.user._id,
                targetRoles: targetRoles || ['All'],
                targetDepartments: targetDepartments || ['All'],
                priority: priority || 'Medium',
                type: type || 'General',
                expiryDate,
                isPinned: isPinned || false,
                attachments
            });

            await announcement.save();

            // Send notifications to targeted users
            const query = {};
            if (!targetRoles.includes('All')) {
                query.role = { $in: targetRoles };
            }

            const users = await User.find(query).select('_id');

            // Filter by department if specified
            if (targetDepartments && !targetDepartments.includes('All')) {
                const employees = await Employee.find({
                    department: { $in: targetDepartments }
                }).populate('user');

                const userIds = employees.map(emp => emp.user._id);
                await notifyNewAnnouncement(userIds, announcement);
            } else {
                const userIds = users.map(u => u._id);
                await notifyNewAnnouncement(userIds, announcement);
            }

            res.status(201).json({
                message: 'Announcement created successfully',
                announcement
            });
        } catch (error) {
            console.error('Create announcement error:', error);
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    }
);

// @route   GET /api/announcements
// @desc    Get announcements
// @access  Private
router.get('/',
    protect,
    [
        query('page').optional().isInt({ min: 1 }),
        query('limit').optional().isInt({ min: 1, max: 100 })
    ],
    validate,
    async (req, res) => {
        try {
            const page = parseInt(req.query.page) || 1;
            const limit = parseInt(req.query.limit) || 10;
            const skip = (page - 1) * limit;

            const query = {
                isActive: true,
                $or: [
                    { expiryDate: { $exists: false } },
                    { expiryDate: null },
                    { expiryDate: { $gte: new Date() } }
                ]
            };

            // Filter by role and department
            const employee = await Employee.findOne({ user: req.user._id });

            query.$or = [
                { targetRoles: 'All' },
                { targetRoles: req.user.role }
            ];

            if (employee) {
                query.$or.push(
                    { targetDepartments: 'All' },
                    { targetDepartments: employee.department }
                );
            }

            const announcements = await Announcement.find(query)
                .populate('author', 'email')
                .sort({ isPinned: -1, publishDate: -1 })
                .skip(skip)
                .limit(limit);

            const total = await Announcement.countDocuments(query);

            res.status(200).json({
                announcements,
                pagination: {
                    page,
                    limit,
                    total,
                    pages: Math.ceil(total / limit)
                }
            });
        } catch (error) {
            console.error('Get announcements error:', error);
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    }
);

// @route   GET /api/announcements/:id
// @desc    Get announcement details
// @access  Private
router.get('/:id',
    protect,
    async (req, res) => {
        try {
            const announcement = await Announcement.findById(req.params.id)
                .populate('author', 'email')
                .populate('comments.user', 'email')
                .populate('likes', 'email');

            if (!announcement) {
                return res.status(404).json({ message: 'Announcement not found' });
            }

            // Add view
            await announcement.addView(req.user._id);

            res.status(200).json({ announcement });
        } catch (error) {
            console.error('Get announcement error:', error);
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    }
);

// @route   PUT /api/announcements/:id
// @desc    Update announcement
// @access  Private (Admin, HR, SuperAdmin)
router.put('/:id',
    protect,
    authorize('Admin', 'HR', 'SuperAdmin'),
    async (req, res) => {
        try {
            const announcement = await Announcement.findByIdAndUpdate(
                req.params.id,
                req.body,
                { new: true, runValidators: true }
            );

            if (!announcement) {
                return res.status(404).json({ message: 'Announcement not found' });
            }

            res.status(200).json({
                message: 'Announcement updated successfully',
                announcement
            });
        } catch (error) {
            console.error('Update announcement error:', error);
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    }
);

// @route   DELETE /api/announcements/:id
// @desc    Delete announcement (soft delete)
// @access  Private (Admin, HR, SuperAdmin)
router.delete('/:id',
    protect,
    authorize('Admin', 'HR', 'SuperAdmin'),
    async (req, res) => {
        try {
            const announcement = await Announcement.findById(req.params.id);

            if (!announcement) {
                return res.status(404).json({ message: 'Announcement not found' });
            }

            announcement.isActive = false;
            await announcement.save();

            res.status(200).json({ message: 'Announcement deleted successfully' });
        } catch (error) {
            console.error('Delete announcement error:', error);
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    }
);

// @route   POST /api/announcements/:id/like
// @desc    Toggle like on announcement
// @access  Private
router.post('/:id/like',
    protect,
    async (req, res) => {
        try {
            const announcement = await Announcement.findById(req.params.id);

            if (!announcement) {
                return res.status(404).json({ message: 'Announcement not found' });
            }

            await announcement.toggleLike(req.user._id);

            res.status(200).json({
                message: 'Like toggled',
                likeCount: announcement.likeCount
            });
        } catch (error) {
            console.error('Toggle like error:', error);
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    }
);

// @route   POST /api/announcements/:id/comment
// @desc    Add comment to announcement
// @access  Private
router.post('/:id/comment',
    protect,
    [
        body('comment').notEmpty().withMessage('Comment is required')
    ],
    validate,
    async (req, res) => {
        try {
            const { comment } = req.body;
            const announcement = await Announcement.findById(req.params.id);

            if (!announcement) {
                return res.status(404).json({ message: 'Announcement not found' });
            }

            announcement.comments.push({
                user: req.user._id,
                comment
            });

            await announcement.save();

            res.status(200).json({
                message: 'Comment added successfully',
                announcement
            });
        } catch (error) {
            console.error('Add comment error:', error);
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    }
);

export default router;

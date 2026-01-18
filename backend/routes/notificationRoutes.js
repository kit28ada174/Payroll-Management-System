import express from 'express';
import { body, query } from 'express-validator';
import Notification from '../models/Notification.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validationMiddleware.js';

const router = express.Router();

// @route   GET /api/notifications
// @desc    Get user notifications
// @access  Private
router.get('/',
    protect,
    [
        query('page').optional().isInt({ min: 1 }),
        query('limit').optional().isInt({ min: 1, max: 100 }),
        query('unreadOnly').optional().isBoolean()
    ],
    validate,
    async (req, res) => {
        try {
            const page = parseInt(req.query.page) || 1;
            const limit = parseInt(req.query.limit) || 20;
            const skip = (page - 1) * limit;
            const unreadOnly = req.query.unreadOnly === 'true';

            const query = { user: req.user._id };
            if (unreadOnly) {
                query.read = false;
            }

            const notifications = await Notification.find(query)
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit);

            const total = await Notification.countDocuments(query);
            const unreadCount = await Notification.countDocuments({
                user: req.user._id,
                read: false
            });

            res.status(200).json({
                notifications,
                pagination: {
                    page,
                    limit,
                    total,
                    pages: Math.ceil(total / limit)
                },
                unreadCount
            });
        } catch (error) {
            console.error('Get notifications error:', error);
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    }
);

// @route   PUT /api/notifications/:id/read
// @desc    Mark notification as read
// @access  Private
router.put('/:id/read',
    protect,
    async (req, res) => {
        try {
            const notification = await Notification.findOne({
                _id: req.params.id,
                user: req.user._id
            });

            if (!notification) {
                return res.status(404).json({ message: 'Notification not found' });
            }

            await notification.markAsRead();

            res.status(200).json({
                message: 'Notification marked as read',
                notification
            });
        } catch (error) {
            console.error('Mark notification read error:', error);
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    }
);

// @route   PUT /api/notifications/read-all
// @desc    Mark all notifications as read
// @access  Private
router.put('/read-all',
    protect,
    async (req, res) => {
        try {
            await Notification.updateMany(
                { user: req.user._id, read: false },
                { read: true, readAt: new Date() }
            );

            res.status(200).json({ message: 'All notifications marked as read' });
        } catch (error) {
            console.error('Mark all read error:', error);
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    }
);

// @route   DELETE /api/notifications/:id
// @desc    Delete notification
// @access  Private
router.delete('/:id',
    protect,
    async (req, res) => {
        try {
            const notification = await Notification.findOneAndDelete({
                _id: req.params.id,
                user: req.user._id
            });

            if (!notification) {
                return res.status(404).json({ message: 'Notification not found' });
            }

            res.status(200).json({ message: 'Notification deleted' });
        } catch (error) {
            console.error('Delete notification error:', error);
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    }
);

// @route   DELETE /api/notifications/clear-all
// @desc    Clear all read notifications
// @access  Private
router.delete('/clear-all',
    protect,
    async (req, res) => {
        try {
            await Notification.deleteMany({
                user: req.user._id,
                read: true
            });

            res.status(200).json({ message: 'All read notifications cleared' });
        } catch (error) {
            console.error('Clear notifications error:', error);
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    }
);

// @route   GET /api/notifications/unread-count
// @desc    Get unread notification count
// @access  Private
router.get('/unread-count',
    protect,
    async (req, res) => {
        try {
            const count = await Notification.countDocuments({
                user: req.user._id,
                read: false
            });

            res.status(200).json({ count });
        } catch (error) {
            console.error('Get unread count error:', error);
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    }
);

export default router;

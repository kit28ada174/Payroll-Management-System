import express from 'express';
import Settings from '../models/Settings.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import AuditLog from '../models/AuditLog.js';

const router = express.Router();

// @route   GET /api/settings
// @desc    Get system settings
// @access  Private
router.get('/', protect, async (req, res) => {
    try {
        let settings = await Settings.findOne({ isSingleton: true });

        // Create default settings if none exist
        if (!settings) {
            settings = await Settings.create({ isSingleton: true });
        }

        res.json(settings);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @route   PUT /api/settings/company
// @desc    Update company information
// @access  Private/Admin
router.put('/company', protect, authorize('Admin'), async (req, res) => {
    try {
        const { companyName, companyAddress, companyEmail, companyPhone } = req.body;

        let settings = await Settings.findOne({ isSingleton: true });

        if (!settings) {
            settings = await Settings.create({ isSingleton: true });
        }

        settings.companyName = companyName || settings.companyName;
        settings.companyAddress = companyAddress || settings.companyAddress;
        settings.companyEmail = companyEmail || settings.companyEmail;
        settings.companyPhone = companyPhone || settings.companyPhone;

        await settings.save();

        // Create audit log
        await AuditLog.create({
            action: 'UPDATE',
            entity: 'Settings',
            entityId: settings._id,
            performedBy: req.user._id,
            description: 'Company information updated'
        });

        res.json(settings);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @route   PUT /api/settings/tax-slabs
// @desc    Update tax slab configuration
// @access  Private/Admin
router.put('/tax-slabs', protect, authorize('Admin'), async (req, res) => {
    try {
        const { taxSlabs } = req.body;

        let settings = await Settings.findOne({ isSingleton: true });

        if (!settings) {
            settings = await Settings.create({ isSingleton: true });
        }

        settings.taxSlabs = taxSlabs;
        await settings.save();

        // Create audit log
        await AuditLog.create({
            action: 'UPDATE',
            entity: 'Settings',
            entityId: settings._id,
            performedBy: req.user._id,
            description: 'Tax slabs updated'
        });

        res.json(settings);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @route   PUT /api/settings/leave-policy
// @desc    Update leave policy
// @access  Private/Admin
router.put('/leave-policy', protect, authorize('Admin'), async (req, res) => {
    try {
        const { leavePolicy } = req.body;

        let settings = await Settings.findOne({ isSingleton: true });

        if (!settings) {
            settings = await Settings.create({ isSingleton: true });
        }

        settings.leavePolicy = {
            ...settings.leavePolicy,
            ...leavePolicy
        };

        await settings.save();

        // Create audit log
        await AuditLog.create({
            action: 'UPDATE',
            entity: 'Settings',
            entityId: settings._id,
            performedBy: req.user._id,
            description: 'Leave policy updated'
        });

        res.json(settings);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @route   PUT /api/settings/payroll
// @desc    Update payroll settings
// @access  Private/Admin
router.put('/payroll', protect, authorize('Admin'), async (req, res) => {
    try {
        const { payrollSettings } = req.body;

        let settings = await Settings.findOne({ isSingleton: true });

        if (!settings) {
            settings = await Settings.create({ isSingleton: true });
        }

        settings.payrollSettings = {
            ...settings.payrollSettings,
            ...payrollSettings
        };

        await settings.save();

        // Create audit log
        await AuditLog.create({
            action: 'UPDATE',
            entity: 'Settings',
            entityId: settings._id,
            performedBy: req.user._id,
            description: 'Payroll settings updated'
        });

        res.json(settings);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

export default router;

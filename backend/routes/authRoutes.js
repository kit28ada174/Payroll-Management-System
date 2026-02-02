import express from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Employee from '../models/Employee.js';
import AuditLog from '../models/AuditLog.js';
import SalaryStructure from '../models/SalaryStructure.js';
import { validate, loginValidation, publicRegisterValidation } from '../middleware/validator.js';
import { calculateIncomeTax } from '../services/payrollService.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// Generate JWT Token
const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRE
    });
};

// @route   POST /api/auth/login
// @desc    Login user
// @access  Public
router.post('/login', validate(loginValidation), async (req, res) => {
    try {
        const { email, password } = req.body;

        // Check if user exists
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        // Check password
        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        // Check if user is active
        if (!user.isActive) {
            return res.status(401).json({ message: 'Account is inactive' });
        }

        // Get employee details if exists
        const employeeData = await Employee.findOne({ user: user._id });

        // Create audit log
        await AuditLog.create({
            action: 'LOGIN',
            entity: 'Auth',
            performedBy: user._id,
            description: `User ${email} logged in`
        });

        // Generate token
        const token = generateToken(user._id);

        res.json({
            token,
            user: {
                id: user._id,
                email: user.email,
                role: user.role,
                employee: employeeData
            }
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @route   POST /api/auth/register
// @desc    Register new user (Admin only)
// @access  Private/Admin
router.post('/register', protect, async (req, res) => {
    try {
        const { email, password, role } = req.body;

        // Check if user already exists
        const userExists = await User.findOne({ email });
        if (userExists) {
            return res.status(400).json({ message: 'User already exists' });
        }

        // Create user
        const user = await User.create({
            email,
            password,
            role: role || 'Employee'
        });

        // Create audit log
        await AuditLog.create({
            action: 'CREATE',
            entity: 'User',
            entityId: user._id,
            performedBy: req.user._id,
            description: `User ${email} created with role ${user.role}`
        });

        res.status(201).json({
            id: user._id,
            email: user.email,
            role: user.role
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @route   POST /api/auth/register-public
// @desc    Public registration for new employees
// @access  Public
// @route   POST /api/auth/register-public
// @desc    Public registration for new employees
// @access  Public
router.post('/register-public', validate(publicRegisterValidation), async (req, res) => {
    try {
        const { email, password, firstName, lastName, phone, dateOfBirth, gender, department, designation, address, bankDetails, college, branch, division, prn, branchDivision, securityQuestion, securityAnswer } = req.body;

        // Check if user already exists
        const userExists = await User.findOne({ email });
        if (userExists) {
            return res.status(400).json({ message: 'Email already registered' });
        }

        // Create user account
        const user = await User.create({
            email,
            password,
            role: 'Employee',
            securityQuestion,
            securityAnswer
        });

        // Generate employee ID
        const count = await Employee.countDocuments();
        const employeeId = `EMP${String(count + 1).padStart(4, '0')}`;

        // Create employee profile
        const employee = await Employee.create({
            employeeId,
            firstName,
            lastName,
            email,
            phone,
            dateOfBirth,
            gender,
            department,
            designation,
            address: address || {},
            bankDetails: {
                ...(bankDetails || {}),
                paymentMethod: req.body.paymentMethod || 'Bank Transfer'
            },
            college,
            branch,
            division,
            prn,
            branchDivision,
            user: user._id,
            joiningDate: req.body.joiningDate || new Date(),
            status: 'Active',
            // Phase 4 additions
            employmentType: req.body.employmentType || 'Full-Time',
            workLocation: req.body.workLocation || 'Office',
            basicSalary: req.body.basicSalary || 0,
            hra: req.body.hra || 0,
            travelAllowance: req.body.travelAllowance || 0,
            medicalAllowance: req.body.medicalAllowance || 0,
            bonusIncentive: req.body.bonusIncentive || 0,
            payFrequency: req.body.payFrequency || 'Monthly',
            overtimeEligible: req.body.overtimeEligible || false,
            panNumber: req.body.panNumber,
            aadhaarNumber: req.body.aadhaarNumber,
            pfAccountNumber: req.body.pfAccountNumber,
            esiNumber: req.body.esiNumber,
            taxRegime: req.body.taxRegime || 'New',
            casualLeaveBalance: req.body.casualLeaveBalance || 12,
            sickLeaveBalance: req.body.sickLeaveBalance || 10,
            earnedLeaveBalance: req.body.earnedLeaveBalance || 15,
            weeklyOff: req.body.weeklyOff || 'Saturday, Sunday'
        });

        // Create initial Salary Structure
        const basicSalary = Number(req.body.basicSalary) || 0;
        const hra = Number(req.body.hra) || 0;
        const allowances = (Number(req.body.travelAllowance) || 0) + (Number(req.body.medicalAllowance) || 0);
        const bonus = Number(req.body.bonusIncentive) || 0;

        const annualGross = (basicSalary + hra + allowances + bonus) * 12;
        const incomeTax = calculateIncomeTax(annualGross);

        await SalaryStructure.create({
            employee: employee._id,
            basicSalary,
            hra,
            allowances,
            bonus,
            providentFund: 0, // Default for now
            professionalTax: 200, // Standard default
            incomeTax,
            otherDeductions: 0,
            effectiveFrom: new Date(),
            isActive: true
        });

        // Create audit log
        await AuditLog.create({
            action: 'CREATE',
            entity: 'Employee',
            entityId: employee._id,
            performedBy: user._id,
            description: `Employee ${firstName} ${lastName} self-registered`
        });

        // Generate token for auto-login
        const token = generateToken(user._id);

        res.status(201).json({
            message: 'Registration successful!',
            token,
            user: {
                id: user._id,
                email: user.email,
                role: user.role,
                employee: employee
            }
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @route   GET /api/auth/me
// @desc    Get current user
// @access  Private
router.get('/me', protect, async (req, res) => {
    try {
        const employeeData = await Employee.findOne({ user: req.user._id });

        res.json({
            user: {
                id: req.user._id,
                email: req.user.email,
                role: req.user.role,
                employee: employeeData
            }
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @route   POST /api/auth/logout
// @desc    Logout user
// @access  Private
router.post('/logout', protect, async (req, res) => {
    try {
        // Create audit log
        await AuditLog.create({
            action: 'LOGOUT',
            entity: 'Auth',
            performedBy: req.user._id,
            description: `User ${req.user.email} logged out`
        });

        res.json({ message: 'Logged out successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @route   PUT /api/auth/change-password
// @desc    Change user password
// @access  Private
router.put('/change-password', protect, async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;

        // Get user with password
        const user = await User.findById(req.user._id);

        // Check current password
        const isMatch = await user.comparePassword(currentPassword);
        if (!isMatch) {
            return res.status(400).json({ message: 'Current password is incorrect' });
        }

        // Update password
        user.password = newPassword;
        await user.save();

        // Create audit log
        await AuditLog.create({
            action: 'UPDATE',
            entity: 'User',
            entityId: user._id,
            performedBy: user._id,
            description: 'Password changed successfully'
        });

        res.json({ message: 'Password changed successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @route   POST /api/auth/forgot-password
// @desc    Get security question for password reset
// @access  Public
router.post('/forgot-password', async (req, res) => {
    try {
        const { email } = req.body;
        const user = await User.findOne({ email });

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        if (!user.securityQuestion) {
            return res.status(400).json({ message: 'No security question set for this account. Please contact Admin.' });
        }

        res.json({ securityQuestion: user.securityQuestion });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @route   POST /api/auth/reset-password-security
// @desc    Reset password using security question
// @access  Public
router.post('/reset-password-security', async (req, res) => {
    try {
        const { email, securityAnswer, newPassword } = req.body;

        // Find user and explicitly select securityAnswer (hidden by default)
        const user = await User.findOne({ email }).select('+securityAnswer');

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        const isMatch = await user.compareSecurityAnswer(securityAnswer);
        if (!isMatch) {
            return res.status(400).json({ message: 'Incorrect security answer' });
        }

        // Update password (hashing handled by pre-save)
        user.password = newPassword;
        await user.save();

        // Create audit log
        await AuditLog.create({
            action: 'UPDATE',
            entity: 'User',
            entityId: user._id,
            performedBy: user._id, // Self-reset
            description: 'Password reset via security question'
        });

        res.json({ message: 'Password reset successful. Please login.' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

export default router;

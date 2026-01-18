import express from 'express';
import { body } from 'express-validator';
import Employee from '../models/Employee.js';
import User from '../models/User.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validationMiddleware.js';
import { uploadSingle, uploadMultiple, setUploadType, setFileFilterType, getFileUrl, deleteFile } from '../middleware/uploadMiddleware.js';

const router = express.Router();

// @route   GET /api/profile/me
// @desc    Get own profile
// @access  Private (Employee)
router.get('/me',
    protect,
    async (req, res) => {
        try {
            const employee = await Employee.findOne({ user: req.user._id })
                .populate('user', '-password')
                .populate('shift')
                .populate('reportingTo', 'firstName lastName designation');

            if (!employee) {
                return res.status(404).json({ message: 'Employee profile not found' });
            }

            res.status(200).json({ employee });
        } catch (error) {
            console.error('Get profile error:', error);
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    }
);

// @route   PUT /api/profile/update
// @desc    Update own profile
// @access  Private (Employee)
router.put('/update',
    protect,
    [
        body('phone').optional().isMobilePhone(),
        body('address').optional().isObject(),
        body('emergencyContact').optional().isObject()
    ],
    validate,
    async (req, res) => {
        try {
            const employee = await Employee.findOne({ user: req.user._id });

            if (!employee) {
                return res.status(404).json({ message: 'Employee profile not found' });
            }

            // Only allow updating certain fields
            const allowedUpdates = ['phone', 'address', 'emergencyContact'];
            const updates = {};

            allowedUpdates.forEach(field => {
                if (req.body[field] !== undefined) {
                    updates[field] = req.body[field];
                }
            });

            Object.assign(employee, updates);
            await employee.save();

            res.status(200).json({
                message: 'Profile updated successfully',
                employee
            });
        } catch (error) {
            console.error('Update profile error:', error);
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    }
);

// @route   POST /api/profile/upload-photo
// @desc    Upload profile picture
// @access  Private (Employee)
router.post('/upload-photo',
    protect,
    setUploadType('profiles'),
    setFileFilterType('images'),
    uploadSingle('profilePicture'),
    async (req, res) => {
        try {
            if (!req.file) {
                return res.status(400).json({ message: 'No file uploaded' });
            }

            const employee = await Employee.findOne({ user: req.user._id });

            if (!employee) {
                return res.status(404).json({ message: 'Employee profile not found' });
            }

            // Delete old profile picture if exists
            if (employee.profilePicture) {
                const oldPath = path.join(__dirname, '../uploads/profiles', path.basename(employee.profilePicture));
                deleteFile(oldPath);
            }

            employee.profilePicture = getFileUrl(req, req.file.filename, 'profiles');
            await employee.save();

            res.status(200).json({
                message: 'Profile picture uploaded successfully',
                profilePicture: employee.profilePicture
            });
        } catch (error) {
            console.error('Upload photo error:', error);
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    }
);

// @route   POST /api/profile/upload-document
// @desc    Upload document
// @access  Private (Employee)
router.post('/upload-document',
    protect,
    setUploadType('documents'),
    setFileFilterType('documents'),
    uploadSingle('document'),
    [
        body('type').isIn(['ID Proof', 'Address Proof', 'Educational Certificate', 'Experience Letter', 'Medical Certificate', 'Other']),
        body('expiryDate').optional().isISO8601()
    ],
    validate,
    async (req, res) => {
        try {
            if (!req.file) {
                return res.status(400).json({ message: 'No file uploaded' });
            }

            const { type, expiryDate } = req.body;

            const employee = await Employee.findOne({ user: req.user._id });

            if (!employee) {
                return res.status(404).json({ message: 'Employee profile not found' });
            }

            const document = {
                type,
                fileName: req.file.originalname,
                fileUrl: getFileUrl(req, req.file.filename, 'documents'),
                expiryDate: expiryDate ? new Date(expiryDate) : null
            };

            employee.documents.push(document);
            await employee.save();

            res.status(200).json({
                message: 'Document uploaded successfully',
                document
            });
        } catch (error) {
            console.error('Upload document error:', error);
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    }
);

// @route   GET /api/profile/documents
// @desc    List documents
// @access  Private (Employee)
router.get('/documents',
    protect,
    async (req, res) => {
        try {
            const employee = await Employee.findOne({ user: req.user._id });

            if (!employee) {
                return res.status(404).json({ message: 'Employee profile not found' });
            }

            res.status(200).json({ documents: employee.documents });
        } catch (error) {
            console.error('Get documents error:', error);
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    }
);

// @route   DELETE /api/profile/document/:id
// @desc    Delete document
// @access  Private (Employee)
router.delete('/document/:id',
    protect,
    async (req, res) => {
        try {
            const employee = await Employee.findOne({ user: req.user._id });

            if (!employee) {
                return res.status(404).json({ message: 'Employee profile not found' });
            }

            const document = employee.documents.id(req.params.id);

            if (!document) {
                return res.status(404).json({ message: 'Document not found' });
            }

            // Delete file from filesystem
            const filePath = path.join(__dirname, '../uploads/documents', path.basename(document.fileUrl));
            deleteFile(filePath);

            document.remove();
            await employee.save();

            res.status(200).json({ message: 'Document deleted successfully' });
        } catch (error) {
            console.error('Delete document error:', error);
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    }
);

// @route   PUT /api/profile/bank-details
// @desc    Update bank details
// @access  Private (Employee)
router.put('/bank-details',
    protect,
    [
        body('accountNumber').notEmpty().withMessage('Account number is required'),
        body('bankName').notEmpty().withMessage('Bank name is required'),
        body('ifscCode').notEmpty().withMessage('IFSC code is required'),
        body('accountHolderName').notEmpty().withMessage('Account holder name is required')
    ],
    validate,
    async (req, res) => {
        try {
            const { accountNumber, bankName, ifscCode, accountHolderName } = req.body;

            const employee = await Employee.findOne({ user: req.user._id });

            if (!employee) {
                return res.status(404).json({ message: 'Employee profile not found' });
            }

            employee.bankDetails = {
                accountNumber,
                bankName,
                ifscCode,
                accountHolderName
            };

            await employee.save();

            res.status(200).json({
                message: 'Bank details updated successfully',
                bankDetails: employee.bankDetails
            });
        } catch (error) {
            console.error('Update bank details error:', error);
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    }
);

// @route   POST /api/profile/add-dependent
// @desc    Add dependent
// @access  Private (Employee)
router.post('/add-dependent',
    protect,
    [
        body('name').notEmpty().withMessage('Name is required'),
        body('relationship').isIn(['Spouse', 'Child', 'Parent', 'Sibling', 'Other']),
        body('dateOfBirth').optional().isISO8601(),
        body('gender').optional().isIn(['Male', 'Female', 'Other'])
    ],
    validate,
    async (req, res) => {
        try {
            const { name, relationship, dateOfBirth, gender } = req.body;

            const employee = await Employee.findOne({ user: req.user._id });

            if (!employee) {
                return res.status(404).json({ message: 'Employee profile not found' });
            }

            employee.dependents.push({
                name,
                relationship,
                dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null,
                gender
            });

            await employee.save();

            res.status(200).json({
                message: 'Dependent added successfully',
                dependents: employee.dependents
            });
        } catch (error) {
            console.error('Add dependent error:', error);
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    }
);

// @route   DELETE /api/profile/dependent/:id
// @desc    Remove dependent
// @access  Private (Employee)
router.delete('/dependent/:id',
    protect,
    async (req, res) => {
        try {
            const employee = await Employee.findOne({ user: req.user._id });

            if (!employee) {
                return res.status(404).json({ message: 'Employee profile not found' });
            }

            const dependent = employee.dependents.id(req.params.id);

            if (!dependent) {
                return res.status(404).json({ message: 'Dependent not found' });
            }

            dependent.remove();
            await employee.save();

            res.status(200).json({ message: 'Dependent removed successfully' });
        } catch (error) {
            console.error('Remove dependent error:', error);
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    }
);

// @route   PUT /api/profile/update-nominee
// @desc    Update nominees
// @access  Private (Employee)
router.put('/update-nominee',
    protect,
    [
        body('nominees').isArray().withMessage('Nominees must be an array'),
        body('nominees.*.name').notEmpty().withMessage('Nominee name is required'),
        body('nominees.*.relationship').notEmpty().withMessage('Relationship is required'),
        body('nominees.*.percentage').isInt({ min: 0, max: 100 }).withMessage('Percentage must be between 0 and 100')
    ],
    validate,
    async (req, res) => {
        try {
            const { nominees } = req.body;

            // Validate total percentage equals 100
            const totalPercentage = nominees.reduce((sum, nominee) => sum + nominee.percentage, 0);

            if (totalPercentage !== 100) {
                return res.status(400).json({ message: 'Total nominee percentage must equal 100%' });
            }

            const employee = await Employee.findOne({ user: req.user._id });

            if (!employee) {
                return res.status(404).json({ message: 'Employee profile not found' });
            }

            employee.nominees = nominees;
            await employee.save();

            res.status(200).json({
                message: 'Nominees updated successfully',
                nominees: employee.nominees
            });
        } catch (error) {
            console.error('Update nominee error:', error);
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    }
);

export default router;

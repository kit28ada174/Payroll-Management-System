import { body, param, query, validationResult } from 'express-validator';

export const validate = (validations) => {
    return async (req, res, next) => {
        await Promise.all(validations.map(validation => validation.run(req)));

        const errors = validationResult(req);
        if (errors.isEmpty()) {
            return next();
        }

        res.status(400).json({
            message: 'Validation Error',
            errors: errors.array()
        });
    };
};

// Common validation rules
export const loginValidation = [
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
];

export const employeeValidation = [
    body('firstName').trim().notEmpty().withMessage('First name is required'),
    body('lastName').trim().notEmpty().withMessage('Last name is required'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('phone').notEmpty().withMessage('Phone is required'),
    body('department').notEmpty().withMessage('Department is required'),
    body('designation').notEmpty().withMessage('Designation is required')
];

export const salaryValidation = [
    body('employee').isMongoId().withMessage('Valid employee ID is required'),
    body('basicSalary').isFloat({ min: 0 }).withMessage('Basic salary must be a positive number')
];

export const payrollValidation = [
    body('month').isInt({ min: 1, max: 12 }).withMessage('Month must be between 1 and 12'),
    body('year').isInt({ min: 2020 }).withMessage('Valid year is required')
];

export const publicRegisterValidation = [
    // Basic User fields
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),

    // Basic Employee fields
    body('firstName').trim().notEmpty().withMessage('First name is required'),
    body('lastName').trim().notEmpty().withMessage('Last name is required'),
    body('phone').matches(/^[0-9]{10,12}$/).withMessage('Phone number must be between 10-12 digits'),
    body('dateOfBirth').notEmpty().withMessage('Date of birth is required'),
    body('gender').isIn(['Male', 'Female', 'Other']).withMessage('Valid gender is required'),
    body('department').notEmpty().withMessage('Department is required'),
    body('designation').notEmpty().withMessage('Designation is required'),

    // College specific fields
    body('college').isIn(['VIT', 'Other']).withMessage('Invalid college selection'),

    // VIT specific fields
    body('prn').if(body('college').equals('VIT')).notEmpty().withMessage('PRN is required for VIT students'),
    body('branchDivision').if(body('college').equals('VIT')).notEmpty().withMessage('Branch & Division is required for VIT students'),

    // Other specific fields
    body('branch').if(body('college').equals('Other')).notEmpty().withMessage('Branch is required for students from other colleges'),
    body('division').if(body('college').equals('Other')).notEmpty().withMessage('Division is required for students from other colleges'),

    // Comprehensive Fields (Optional during public registration but available)
    body('employmentType').optional().isIn(['Full-Time', 'Part-Time', 'Contract', 'Intern']),
    body('workLocation').optional().isIn(['Office', 'Remote', 'Hybrid']),
    body('paymentMethod').optional().isIn(['Bank Transfer', 'Cheque']),
    body('taxRegime').optional().isIn(['Old', 'New']),
    body('basicSalary').optional().isNumeric().withMessage('Basic salary must be a number'),
    body('hra').optional().isNumeric(),
    body('panNumber').optional().matches(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/).withMessage('Invalid PAN format (e.g. ABCDE1234F)'),
    body('aadhaarNumber').optional().matches(/^[0-9]{12}$/).withMessage('Aadhaar must be exactly 12 digits')
];

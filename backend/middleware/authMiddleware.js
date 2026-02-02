import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Employee from '../models/Employee.js';

export const protect = async (req, res, next) => {
    try {
        let token;

        if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
            token = req.headers.authorization.split(' ')[1];
        }

        if (!token) {
            return res.status(401).json({ message: 'Not authorized, no token' });
        }

        // Verify token
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Get user from token
        req.user = await User.findById(decoded.id).select('-password');

        if (!req.user || !req.user.isActive) {
            return res.status(401).json({ message: 'User not found or inactive' });
        }

        // Attach employeeId if role is Employee, HR, Admin, or SuperAdmin
        const role = req.user.role ? req.user.role.toLowerCase() : '';
        if (['employee', 'hr', 'admin', 'superadmin'].includes(role)) {
            const employee = await Employee.findOne({ user: req.user._id });
            if (employee) {
                req.user.employeeId = employee._id;
            }
        }

        next();
    } catch (error) {
        return res.status(401).json({ message: 'Not authorized, token failed' });
    }
};

// Role-based authorization
export const authorize = (...roles) => {
    return (req, res, next) => {
        if (!req.user || !req.user.role) {
            return res.status(401).json({ message: 'Not authorized, user role not found' });
        }

        const userRole = req.user.role.toLowerCase();
        const authorizedRoles = roles.map(role => role.toLowerCase());

        if (!authorizedRoles.includes(userRole)) {
            return res.status(403).json({
                message: `User role '${req.user.role}' is not authorized to access this route`
            });
        }
        next();
    };
};

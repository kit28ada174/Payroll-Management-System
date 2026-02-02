import express from 'express';
// Force restart for Super Admin routes - Final Fixes 2
import { createServer } from 'http';
import { Server } from 'socket.io';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { setIO } from './socket.js';

// Import existing routes
import authRoutes from './routes/authRoutes.js';
import employeeRoutes from './routes/employeeRoutes.js';
import salaryRoutes from './routes/salaryRoutes.js';
import payrollRoutes from './routes/payrollRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import settingsRoutes from './routes/settingsRoutes.js';
import userRoutes from './routes/userRoutes.js';

// Import Phase 1 routes
import attendanceRoutes from './routes/attendanceRoutes.js';
import shiftRoutes from './routes/shiftRoutes.js';
import leaveRoutes from './routes/leaveRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import announcementRoutes from './routes/announcementRoutes.js';
import profileRoutes from './routes/profileRoutes.js';

// Import Phase 2 routes
import bonusRoutes from './routes/bonusRoutes.js';
import reimbursementRoutes from './routes/reimbursementRoutes.js';
import loanRoutes from './routes/loanRoutes.js';
import complianceRoutes from './routes/complianceRoutes.js';
import revisionRoutes from './routes/revisionRoutes.js';
import arrearsRoutes from './routes/arrearsRoutes.js';

import { errorHandler } from './middleware/errorHandler.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const httpServer = createServer(app);

// Socket.io setup
export const io = new Server(httpServer, {
    cors: {
        origin: process.env.FRONTEND_URL || 'http://localhost:5173',
        methods: ['GET', 'POST']
    }
});
setIO(io);

// Socket.io connection handling
io.on('connection', (socket) => {
    console.log('User connected:', socket.id);

    // Join user to their own room for targeted notifications
    socket.on('join', (userId) => {
        socket.join(userId);
        console.log(`User ${userId} joined their room`);
    });

    socket.on('disconnect', () => {
        console.log('User disconnected:', socket.id);
    });
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Debug Logging Middleware
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`);
    next();
});

// Serve static files (uploads)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Database Connection
mongoose.connect(process.env.MONGODB_URI)
    .then(() => console.log('✅ MongoDB Connected Successfully'))
    .catch((err) => console.error('❌ MongoDB Connection Error:', err));

// Existing Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes); // Moved up for priority
app.use('/api/employees', employeeRoutes);
app.use('/api/salary', salaryRoutes);
app.use('/api/payroll', payrollRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/settings', settingsRoutes);

// Phase 1: Core HR Features Routes
app.use('/api/attendance', attendanceRoutes);
app.use('/api/shifts', shiftRoutes);
app.use('/api/leaves', leaveRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/announcements', announcementRoutes);
app.use('/api/profile', profileRoutes);

// Phase 2: Advanced Payroll Features Routes
app.use('/api/bonuses', bonusRoutes);
app.use('/api/reimbursements', reimbursementRoutes);
app.use('/api/loans', loanRoutes);
app.use('/api/compliance', complianceRoutes);
app.use('/api/revisions', revisionRoutes);
app.use('/api/arrears', arrearsRoutes);

// Health Check
app.get('/api/health', (req, res) => {
    res.json({
        status: 'OK',
        message: 'Payroll Management System API is running',
        features: {
            // Phase 1
            attendance: true,
            leaves: true,
            notifications: true,
            announcements: true,
            shifts: true,
            profile: true,
            // Phase 2
            bonuses: true,
            reimbursements: true,
            loans: true,
            compliance: true,
            revisions: true,
            arrears: true
        }
    });
});

// Error Handler (must be last)
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
httpServer.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`✅ Loan Model Updated (Defaults Fix) - Restart Confirmed`);
    console.log(`📡 Socket.io enabled for real-time notifications`);
    console.log(`📁 File uploads enabled at /uploads`);
});

export default app;

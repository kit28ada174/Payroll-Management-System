
import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import ProtectedRoute from './components/ProtectedRoute';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import Toast from './components/Toast';
import Login from './pages/Login';
import Register from './pages/Register';
import AdminDashboard from './pages/AdminDashboard';
import HRDashboard from './pages/HRDashboard';
import EmployeeDashboard from './pages/EmployeeDashboard';
import EmployeeManagement from './pages/EmployeeManagement';
import SalaryManagement from './pages/SalaryManagement';
import PayrollManagement from './pages/PayrollManagement';
import MySalary from './pages/MySalary';
import MyPayslips from './pages/MyPayslips';
import Profile from './pages/Profile';

// Phase 1: Attendance & Time Management
import AttendanceDashboard from './pages/AttendanceDashboard';
import AttendanceCalendar from './pages/AttendanceCalendar';
import AttendanceReport from './pages/AttendanceReport';
import ShiftManagement from './pages/ShiftManagement';

// Phase 1: Leave Management
import LeaveApplication from './pages/LeaveApplication';
import LeaveApproval from './pages/LeaveApproval';
import LeaveBalance from './pages/LeaveBalance';
import LeaveCalendar from './pages/LeaveCalendar';

// Phase 1: Employee Self-Service
import EmployeeProfile from './pages/Profile';

// Phase 1: Communication & Notifications
import AnnouncementBoard from './pages/AnnouncementBoard';

import CreateAnnouncement from './pages/CreateAnnouncement';

// Phase 2: Advanced Payroll
import BonusDashboard from './pages/BonusDashboard';
import ReimbursementManager from './pages/ReimbursementManager';
import LoanManager from './pages/LoanManager';

// Services
import socketService from './services/socket';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

// Dashboard Router Component
const DashboardRouter = () => {
    const { user } = useAuth();

    if (!user) return null;

    if (user.role === 'Admin') {
        return <AdminDashboard />;
    } else if (user.role === 'HR') {
        return <HRDashboard />;
    } else {
        return <EmployeeDashboard />;
    }
};

// Main Layout Component
const MainLayout = ({ children }) => {
    return (
        <>
            <Navbar />
            <div style={{ marginTop: 'var(--navbar-height)' }} className="d-flex">
                <Sidebar />
                <main className="flex-grow-1">
                    {children}
                </main>
            </div>
        </>
    );
};

const AppContent = () => {
    const { user } = useAuth();

    React.useEffect(() => {
        if (user?._id) {
            socketService.connect(user._id);

            // Request notification permission
            if ('Notification' in window && Notification.permission === 'default') {
                Notification.requestPermission();
            }
        }

        return () => {
            socketService.disconnect();
        };
    }, [user]);

    return (
        <>
            <Toast />
            <ToastContainer position="top-right" autoClose={3000} />
            <Routes>
                {/* Public Routes */}
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />

                {/* Protected Routes */}
                <Route
                    path="/dashboard"
                    element={
                        <ProtectedRoute>
                            <MainLayout>
                                <DashboardRouter />
                            </MainLayout>
                        </ProtectedRoute>
                    }
                />

                {/* Placeholder routes for future pages */}
                <Route
                    path="/employees"
                    element={
                        <ProtectedRoute allowedRoles={['Admin', 'HR']}>
                            <MainLayout>
                                <EmployeeManagement />
                            </MainLayout>
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/salary"
                    element={
                        <ProtectedRoute allowedRoles={['Admin', 'HR']}>
                            <MainLayout>
                                <SalaryManagement />
                            </MainLayout>
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/payroll"
                    element={
                        <ProtectedRoute allowedRoles={['Admin', 'HR']}>
                            <MainLayout>
                                <PayrollManagement />
                            </MainLayout>
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/reports"
                    element={
                        <ProtectedRoute allowedRoles={['Admin', 'HR']}>
                            <MainLayout>
                                <div className="p-4">
                                    <h2>Reports</h2>
                                    <p>Coming soon...</p>
                                </div>
                            </MainLayout>
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/profile"
                    element={
                        <ProtectedRoute>
                            <MainLayout>
                                <Profile />
                            </MainLayout>
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/my-salary"
                    element={
                        <ProtectedRoute allowedRoles={['Employee']}>
                            <MainLayout>
                                <MySalary />
                            </MainLayout>
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/my-payslips"
                    element={
                        <ProtectedRoute allowedRoles={['Employee']}>
                            <MainLayout>
                                <MyPayslips />
                            </MainLayout>
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/settings"
                    element={
                        <ProtectedRoute allowedRoles={['Admin']}>
                            <MainLayout>
                                <div className="p-4">
                                    <h2>Settings</h2>
                                    <p>Coming soon...</p>
                                </div>
                            </MainLayout>
                        </ProtectedRoute>
                    }
                />

                {/* Phase 1: Attendance Routes */}
                <Route
                    path="/attendance"
                    element={
                        <ProtectedRoute>
                            <MainLayout>
                                <AttendanceDashboard />
                            </MainLayout>
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/attendance/calendar"
                    element={
                        <ProtectedRoute>
                            <MainLayout>
                                <AttendanceCalendar />
                            </MainLayout>
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/attendance/report"
                    element={
                        <ProtectedRoute allowedRoles={['Admin', 'HR']}>
                            <MainLayout>
                                <AttendanceReport />
                            </MainLayout>
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/shifts"
                    element={
                        <ProtectedRoute allowedRoles={['Admin', 'HR']}>
                            <MainLayout>
                                <ShiftManagement />
                            </MainLayout>
                        </ProtectedRoute>
                    }
                />

                {/* Phase 1: Leave Routes */}
                <Route
                    path="/leaves"
                    element={
                        <ProtectedRoute>
                            <MainLayout>
                                <LeaveApplication />
                            </MainLayout>
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/leaves/approval"
                    element={
                        <ProtectedRoute allowedRoles={['Admin', 'HR']}>
                            <MainLayout>
                                <LeaveApproval />
                            </MainLayout>
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/leaves/balance"
                    element={
                        <ProtectedRoute>
                            <MainLayout>
                                <LeaveBalance />
                            </MainLayout>
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/leaves/calendar"
                    element={
                        <ProtectedRoute>
                            <MainLayout>
                                <LeaveCalendar />
                            </MainLayout>
                        </ProtectedRoute>
                    }
                />

                {/* Phase 1: Profile Routes */}
                <Route
                    path="/employee-profile"
                    element={
                        <ProtectedRoute>
                            <MainLayout>
                                <EmployeeProfile />
                            </MainLayout>
                        </ProtectedRoute>
                    }
                />

                {/* Phase 1: Announcement Routes */}
                <Route
                    path="/announcements"
                    element={
                        <ProtectedRoute>
                            <MainLayout>
                                <AnnouncementBoard />
                            </MainLayout>
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/announcements/create"
                    element={
                        <ProtectedRoute allowedRoles={['Admin', 'HR']}>
                            <MainLayout>
                                <CreateAnnouncement />
                            </MainLayout>
                        </ProtectedRoute>
                    }
                />

                {/* Phase 2: Advanced Payroll Routes */}
                <Route
                    path="/bonuses"
                    element={
                        <ProtectedRoute>
                            <MainLayout>
                                <BonusDashboard />
                            </MainLayout>
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/reimbursements"
                    element={
                        <ProtectedRoute>
                            <MainLayout>
                                <ReimbursementManager />
                            </MainLayout>
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/loans"
                    element={
                        <ProtectedRoute>
                            <MainLayout>
                                <LoanManager />
                            </MainLayout>
                        </ProtectedRoute>
                    }
                />

                {/* Default Redirect */}
                <Route path="/" element={<Navigate to="/dashboard" replace />} />
                <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
        </>
    );
};

function App() {
    return (
        <Router>
            <ThemeProvider>
                <AuthProvider>
                    <AppContent />
                </AuthProvider>
            </ThemeProvider>
        </Router>
    );
}

export default App;

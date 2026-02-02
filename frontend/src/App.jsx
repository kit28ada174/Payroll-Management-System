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
import ForgotPassword from './pages/ForgotPassword';
import AdminDashboard from './pages/AdminDashboard';
import HRDashboard from './pages/HRDashboard';
import EmployeeDashboard from './pages/EmployeeDashboard';
import EmployeeManagement from './pages/EmployeeManagement';
import SalaryManagement from './pages/SalaryManagement';
import PayrollManagement from './pages/PayrollManagement';
import MySalary from './pages/MySalary';
import MyPayslips from './pages/MyPayslips';
import Profile from './pages/Profile';
import AttendanceDashboard from './pages/AttendanceDashboard';
import AttendanceCalendar from './pages/AttendanceCalendar';
import AttendanceReport from './pages/AttendanceReport';
import ShiftManagement from './pages/ShiftManagement';
import LeaveApplication from './pages/LeaveApplication';
import LeaveApproval from './pages/LeaveApproval';
import LeaveBalance from './pages/LeaveBalance';
import LeaveCalendar from './pages/LeaveCalendar';
import AnnouncementBoard from './pages/AnnouncementBoard';
import CreateAnnouncement from './pages/CreateAnnouncement';
import BonusDashboard from './pages/BonusDashboard';
import ReimbursementManager from './pages/ReimbursementManager';
import LoanManager from './pages/LoanManager';
import UserManagement from './pages/UserManagement';

const DashboardRouter = () => {
    const { user } = useAuth();
    if (!user) return null;
    if (user.role === 'Admin' || user.role === 'SuperAdmin') return <AdminDashboard />;
    if (user.role === 'HR') return <HRDashboard />;
    return <EmployeeDashboard />;
};

const MainLayout = ({ children }) => {
    return (
        <>
            <Navbar />
            <div style={{ marginTop: 'var(--navbar-height)' }} className="d-flex">
                <Sidebar />
                <main className="flex-grow-1">{children}</main>
            </div>
        </>
    );
};

const App = () => {
    return (
        <Router>
            <ThemeProvider>
                <AuthProvider>
                    <Toast />
                    <Routes>
                        <Route path="/login" element={<Login />} />
                        <Route path="/register" element={<Register />} />
                        <Route path="/forgot-password" element={<ForgotPassword />} />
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
                        <Route
                            path="/employees"
                            element={
                                <ProtectedRoute allowedRoles={['Admin', 'HR', 'SuperAdmin']}>
                                    <MainLayout>
                                        <EmployeeManagement />
                                    </MainLayout>
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="/users"
                            element={
                                <ProtectedRoute allowedRoles={['SuperAdmin']}>
                                    <MainLayout>
                                        <UserManagement />
                                    </MainLayout>
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="/salary"
                            element={
                                <ProtectedRoute allowedRoles={['Admin', 'HR', 'SuperAdmin']}>
                                    <MainLayout>
                                        <SalaryManagement />
                                    </MainLayout>
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="/payroll"
                            element={
                                <ProtectedRoute allowedRoles={['Admin', 'HR', 'SuperAdmin']}>
                                    <MainLayout>
                                        <PayrollManagement />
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
                                <ProtectedRoute allowedRoles={['Employee', 'Admin', 'HR', 'SuperAdmin']}>
                                    <MainLayout>
                                        <MySalary />
                                    </MainLayout>
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="/my-payslips"
                            element={
                                <ProtectedRoute allowedRoles={['Employee', 'Admin', 'HR', 'SuperAdmin']}>
                                    <MainLayout>
                                        <MyPayslips />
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
                                <ProtectedRoute allowedRoles={['Admin', 'HR', 'SuperAdmin']}>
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
                                <ProtectedRoute allowedRoles={['Admin', 'HR', 'SuperAdmin']}>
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
                                <ProtectedRoute allowedRoles={['Admin', 'HR', 'SuperAdmin']}>
                                    <MainLayout>
                                        <CreateAnnouncement />
                                    </MainLayout>
                                </ProtectedRoute>
                            }
                        />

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

                        <Route path="/" element={<Navigate to="/dashboard" replace />} />
                        <Route path="*" element={<Navigate to="/dashboard" replace />} />
                    </Routes>
                </AuthProvider>
            </ThemeProvider>
        </Router>
    );
};

export default App;

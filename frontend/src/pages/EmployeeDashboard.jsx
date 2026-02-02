import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Table, Button, Spinner, Badge, Alert } from 'react-bootstrap';
import { FaMoneyBillWave, FaDownload, FaChartPie, FaSignInAlt, FaSignOutAlt, FaClock } from 'react-icons/fa';
import { Doughnut } from 'react-chartjs-2';
import StatCard from '../components/StatCard';
import SkeletonLoader from '../components/SkeletonLoader';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, formatDate, getMonthName } from '../utils/helpers';
import { showToast } from '../components/Toast';
import { clockIn, clockOut, getTodayStatus } from '../services/attendanceService';

const EmployeeDashboard = () => {
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const { user } = useAuth();

    // Attendance State
    const [todayStatus, setTodayStatus] = useState(null);
    const [clockingIn, setClockingIn] = useState(false);
    const [clockingOut, setClockingOut] = useState(false);

    useEffect(() => {
        if (user?.employee?._id) {
            fetchDashboardData();
            fetchTodayStatus();
        }
    }, [user]);

    const fetchDashboardData = async () => {
        try {
            const response = await api.get(`/dashboard/employee/${user.employee._id}`);
            setStats(response.data);
        } catch (error) {
            console.error('Error fetching dashboard data:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchTodayStatus = async () => {
        try {
            const data = await getTodayStatus();
            setTodayStatus(data);
        } catch (error) {
            console.error('Error fetching today status:', error);
        }
    };

    const handleClockIn = async () => {
        setClockingIn(true);
        try {
            let clockInData = {};
            try {
                const getPosition = () => new Promise((resolve, reject) => navigator.geolocation.getCurrentPosition(resolve, reject));
                const position = await getPosition();
                clockInData = { latitude: position.coords.latitude, longitude: position.coords.longitude, address: 'Current Location' };
            } catch (e) { console.error('Geo error', e); }

            const response = await clockIn(clockInData);
            if (response.attendance) setTodayStatus(response);
            showToast('Clocked in successfully!', 'success');
            setTimeout(() => fetchTodayStatus(), 1000);
        } catch (error) {
            showToast(error.response?.data?.message || 'Failed to clock in', 'danger');
        } finally {
            setClockingIn(false);
        }
    };

    const handleClockOut = async () => {
        setClockingOut(true);
        try {
            let clockOutData = {};
            try {
                const getPosition = () => new Promise((resolve, reject) => navigator.geolocation.getCurrentPosition(resolve, reject));
                const position = await getPosition();
                clockOutData = { latitude: position.coords.latitude, longitude: position.coords.longitude, address: 'Current Location' };
            } catch (e) { console.error('Geo error', e); }

            const response = await clockOut(clockOutData);
            if (response.attendance) setTodayStatus(response);
            showToast(`Clocked out! Work hours: ${response.workHours?.toFixed(2) || 0} hrs`, 'success');
            setTimeout(() => fetchTodayStatus(), 1000);
        } catch (error) {
            showToast(error.response?.data?.message || 'Failed to clock out', 'danger');
        } finally {
            setClockingOut(false);
        }
    };

    const downloadPayslip = async (payrollId) => {
        try {
            const response = await api.get(`/payroll/${payrollId}/payslip`, {
                responseType: 'blob'
            });

            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `payslip_${payrollId}.pdf`);
            document.body.appendChild(link);
            link.click();
            link.remove();

            showToast('Payslip downloaded successfully', 'success');
        } catch (error) {
            showToast('Error downloading payslip', 'danger');
        }
    };

    if (loading) {
        return (
            <Container fluid className="p-4">
                <SkeletonLoader type="card" rows={4} />
            </Container>
        );
    }

    const salary = stats?.salaryStructure;

    // Prepare salary breakdown chart
    const salaryChartData = salary ? {
        labels: ['Basic Salary', 'HRA', 'Allowances', 'Bonus'],
        datasets: [
            {
                data: [salary.basicSalary, salary.hra, salary.allowances, salary.bonus],
                backgroundColor: ['#6366f1', '#8b5cf6', '#ec4899', '#10b981']
            }
        ]
    } : null;

    return (
        <Container fluid className="p-4">
            <h2 className="mb-4 fw-bold">My Dashboard</h2>

            {/* Attendance Action Card */}
            <Row className="mb-4">
                <Col md={12}>
                    <Card className="shadow-sm border-0">
                        <Card.Body className="d-flex justify-content-between align-items-center flex-wrap gap-3">
                            {/* Hide Attendance controls for SuperAdmin */}
                            {user?.role !== 'SuperAdmin' ? (
                                <>
                                    <div className="d-flex align-items-center">
                                        <div className="p-3 rounded-circle bg-light me-3">
                                            <FaClock size={24} className="text-primary" />
                                        </div>
                                        <div>
                                            <h5 className="mb-1 fw-bold">Today's Attendance</h5>
                                            <div className="d-flex gap-3 text-muted small">
                                                <span>In: {todayStatus?.attendance?.clockIn?.time ? new Date(todayStatus.attendance.clockIn.time).toLocaleTimeString() : '--:--'}</span>
                                                <span>Out: {todayStatus?.attendance?.clockOut?.time ? new Date(todayStatus.attendance.clockOut.time).toLocaleTimeString() : '--:--'}</span>
                                                <Badge bg={todayStatus?.attendance?.status === 'Present' ? 'success' : 'warning'}>{todayStatus?.attendance?.status || 'Not Marked'}</Badge>
                                            </div>
                                        </div>
                                    </div>
                                    <div>
                                        {!todayStatus?.isClockedIn ? (
                                            <Button variant="success" size="lg" onClick={handleClockIn} disabled={clockingIn} className="px-4">
                                                {clockingIn ? <Spinner animation="border" size="sm" /> : <><FaSignInAlt className="me-2" />Clock In</>}
                                            </Button>
                                        ) : !todayStatus?.isClockedOut ? (
                                            <Button variant="danger" size="lg" onClick={handleClockOut} disabled={clockingOut} className="px-4">
                                                {clockingOut ? <Spinner animation="border" size="sm" /> : <><FaSignOutAlt className="me-2" />Clock Out</>}
                                            </Button>
                                        ) : (
                                            <Alert variant="info" className="mb-0 d-inline-block py-2 px-3"><FaClock className="me-2" />Shift Completed</Alert>
                                        )}
                                    </div>
                                </>
                            ) : (
                                <Alert variant="info" className="m-0 w-100">Attendance tracking is not required for Super Admins.</Alert>
                            )}
                        </Card.Body>
                    </Card>
                </Col>
            </Row>

            {/* Stats Cards */}
            <Row className="g-4 mb-4">
                <Col md={6} lg={3}>
                    <StatCard
                        title="Gross Salary"
                        value={formatCurrency(salary?.grossSalary || 0)}
                        icon={<FaMoneyBillWave size={24} className="text-success" />}
                        color="success"
                    />
                </Col>
                <Col md={6} lg={3}>
                    <StatCard
                        title="Deductions"
                        value={formatCurrency(salary?.totalDeductions || 0)}
                        icon={<FaMoneyBillWave size={24} className="text-danger" />}
                        color="danger"
                    />
                </Col>
                <Col md={6} lg={3}>
                    <StatCard
                        title="Net Salary"
                        value={formatCurrency(salary?.netSalary || 0)}
                        icon={<FaMoneyBillWave size={24} className="text-primary" />}
                        color="primary"
                    />
                </Col>
                <Col md={6} lg={3}>
                    <StatCard
                        title="YTD Earnings"
                        value={formatCurrency(stats?.ytdEarnings?.totalNet || 0)}
                        icon={<FaChartPie size={24} className="text-info" />}
                        color="info"
                    />
                </Col>
            </Row>

            <Row className="g-4">
                {/* Salary Breakdown */}
                <Col lg={4}>
                    <Card className="h-100">
                        <Card.Body>
                            <h5 className="mb-3">Salary Breakdown</h5>
                            {salaryChartData && (
                                <Doughnut data={salaryChartData} options={{ responsive: true }} />
                            )}
                            <div className="mt-3">
                                <div className="d-flex justify-content-between mb-2">
                                    <span>Basic Salary:</span>
                                    <strong>{formatCurrency(salary?.basicSalary || 0)}</strong>
                                </div>
                                <div className="d-flex justify-content-between mb-2">
                                    <span>HRA:</span>
                                    <strong>{formatCurrency(salary?.hra || 0)}</strong>
                                </div>
                                <div className="d-flex justify-content-between mb-2">
                                    <span>Allowances:</span>
                                    <strong>{formatCurrency(salary?.allowances || 0)}</strong>
                                </div>
                                <div className="d-flex justify-content-between">
                                    <span>Bonus:</span>
                                    <strong>{formatCurrency(salary?.bonus || 0)}</strong>
                                </div>
                            </div>
                        </Card.Body>
                    </Card>
                </Col>

                {/* Recent Payslips */}
                <Col lg={8}>
                    <Card className="h-100">
                        <Card.Body>
                            <h5 className="mb-3">Recent Payslips</h5>
                            <Table responsive hover>
                                <thead>
                                    <tr>
                                        <th>Month</th>
                                        <th>Gross</th>
                                        <th>Deductions</th>
                                        <th>Net Pay</th>
                                        <th>Status</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {stats?.recentPayrolls?.map((payroll) => (
                                        <tr key={payroll._id}>
                                            <td>{getMonthName(payroll.month)} {payroll.year}</td>
                                            <td>{formatCurrency(payroll.grossSalary)}</td>
                                            <td>{formatCurrency(payroll.totalDeductions)}</td>
                                            <td className="fw-bold">{formatCurrency(payroll.netSalary)}</td>
                                            <td>
                                                <span className={`badge bg-${payroll.status === 'Locked' ? 'info' : payroll.status === 'Approved' ? 'success' : 'warning'}`}>
                                                    {payroll.status}
                                                </span>
                                            </td>
                                            <td>
                                                {(payroll.status === 'Approved' || payroll.status === 'Locked') && (
                                                    <Button
                                                        size="sm"
                                                        variant="outline-primary"
                                                        onClick={() => downloadPayslip(payroll._id)}
                                                    >
                                                        <FaDownload className="me-1" /> Download
                                                    </Button>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </Table>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>
        </Container>
    );
};

export default EmployeeDashboard;

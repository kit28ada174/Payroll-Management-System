import { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Button, Alert, Spinner, Badge, Form } from 'react-bootstrap';
import { FaClock, FaSignInAlt, FaSignOutAlt, FaCalendarAlt, FaChartPie, FaUmbrellaBeach, FaUserClock } from 'react-icons/fa';
import { motion } from 'framer-motion';
import { clockIn, clockOut, getTodayStatus, getMyAttendance, getEmployeeAttendance, getDailyStats } from '../services/attendanceService';
import { showToast } from '../components/Toast';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';

const AttendanceDashboard = () => {
    const { user } = useAuth();
    const [loading, setLoading] = useState(true);

    // Employee View State
    const [todayStatus, setTodayStatus] = useState(null);
    const [monthlyAttendance, setMonthlyAttendance] = useState([]);
    const [summary, setSummary] = useState(null);
    const [clockingIn, setClockingIn] = useState(false);
    const [clockingOut, setClockingOut] = useState(false);

    // Admin View State
    const isAdminView = ['Admin', 'HR', 'SuperAdmin'].includes(user?.role);
    const [employees, setEmployees] = useState([]);
    const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
    const [dailyStats, setDailyStats] = useState(null);
    const [holidays, setHolidays] = useState([]);

    useEffect(() => {
        if (isAdminView) {
            fetchAdminData();
            // Fetch personal attendance status for Admin/HR so they can clock in
            if (user?.role !== 'SuperAdmin') {
                fetchTodayStatus();
            }
        } else {
            fetchEmployeeData();
        }
    }, [isAdminView]);

    useEffect(() => {
        if (isAdminView && selectedEmployeeId) {
            fetchSelectedEmployeeData(selectedEmployeeId);
        }
    }, [selectedEmployeeId]);

    const fetchEmployeeData = async () => {
        setLoading(true);
        try {
            await Promise.all([fetchTodayStatus(), fetchMonthlyAttendance()]);
        } finally {
            setLoading(false);
        }
    };

    const fetchAdminData = async () => {
        setLoading(true);
        try {
            const [statsRes, employeesRes, holidaysRes] = await Promise.all([
                getDailyStats(),
                api.get('/employees?limit=1000'),
                api.get('/announcements?type=Holiday&limit=5')
            ]);

            setDailyStats(statsRes);
            setEmployees(employeesRes.data.employees);

            // Filter future holidays
            const upcomingHolidays = (holidaysRes.data.announcements || [])
                .filter(h => new Date(h.expiryDate || h.createdAt) >= new Date())
                .sort((a, b) => new Date(a.expiryDate || a.createdAt) - new Date(b.expiryDate || b.createdAt));
            setHolidays(upcomingHolidays);

        } catch (error) {
            console.error('Error fetching admin data:', error);
            showToast('Failed to load dashboard data', 'danger');
        } finally {
            setLoading(false);
        }
    };

    const fetchSelectedEmployeeData = async (empId) => {
        try {
            const currentDate = new Date();
            const data = await getEmployeeAttendance(empId, currentDate.getMonth() + 1, currentDate.getFullYear());
            setMonthlyAttendance(data.attendance);
            // setSummary(data.summary); // Only if backend provides summary for this endpoint, otherwise calc manually
        } catch (error) {
            console.error('Error fetching employee attendance:', error);
            showToast('Failed to load employee attendance', 'danger');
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

    const fetchMonthlyAttendance = async () => {
        try {
            const currentDate = new Date();
            const data = await getMyAttendance(currentDate.getMonth() + 1, currentDate.getFullYear());
            setMonthlyAttendance(data.attendance);
            setSummary(data.summary);
        } catch (error) {
            console.error('Error fetching attendance:', error);
        }
    };

    const handleClockIn = async () => {
        if (user?.role === 'SuperAdmin') return; // Only SuperAdmin is restricted
        setClockingIn(true);
        try {
            let clockInData = {};
            // Geolocation logic... (Simplified for brevity, same as before)
            try {
                const getPosition = () => new Promise((resolve, reject) => navigator.geolocation.getCurrentPosition(resolve, reject));
                const position = await getPosition();
                clockInData = { latitude: position.coords.latitude, longitude: position.coords.longitude, address: 'Current Location' };
            } catch (e) { console.error('Geo error', e); }

            const response = await clockIn(clockInData);
            if (response.attendance) setTodayStatus(response);
            showToast('Clocked in successfully!', 'success');
            fetchMonthlyAttendance();
            setTimeout(() => fetchTodayStatus(), 1000);
        } catch (error) {
            showToast(error.response?.data?.message || 'Failed to clock in', 'danger');
        } finally {
            setClockingIn(false);
        }
    };

    const handleClockOut = async () => {
        if (user?.role === 'SuperAdmin') return;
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
            fetchMonthlyAttendance();
            setTimeout(() => fetchTodayStatus(), 1000);
        } catch (error) {
            showToast(error.response?.data?.message || 'Failed to clock out', 'danger');
        } finally {
            setClockingOut(false);
        }
    };

    const getStatusBadge = (status) => {
        const badges = { 'Present': 'success', 'Absent': 'danger', 'Late': 'warning', 'Half Day': 'info', 'On Leave': 'secondary', 'Holiday': 'primary' };
        return badges[status] || 'secondary';
    };

    if (loading && !dailyStats && !todayStatus) {
        return <Container className="mt-4 text-center"><Spinner animation="border" variant="primary" /></Container>;
    }

    return (
        <Container className="mt-4">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
                <div className="d-flex justify-content-between align-items-center mb-4">
                    <h2 className="mb-0">
                        <FaClock className="me-2" />
                        Attendance Dashboard
                    </h2>
                    {isAdminView && (
                        <div style={{ width: '300px' }}>
                            <Form.Select
                                value={selectedEmployeeId}
                                onChange={(e) => setSelectedEmployeeId(e.target.value)}
                                className="shadow-sm"
                            >
                                <option value="">Select Employee to View Log...</option>
                                {employees.map(emp => (
                                    <option key={emp._id} value={emp._id}>{emp.firstName} {emp.lastName} ({emp.employeeId})</option>
                                ))}
                            </Form.Select>
                        </div>
                    )}
                </div>

                {/* ADMIN VIEW: Daily Stats & Holidays */}
                {isAdminView && dailyStats && (
                    <Row className="mb-4">
                        <Col md={8}>
                            <Card className="shadow-sm border-0 h-100">
                                <Card.Header className="bg-white fw-bold"><FaChartPie className="me-2 text-primary" />Today's Overview</Card.Header>
                                <Card.Body>
                                    <Row className="text-center g-3">
                                        <Col xs={6} md={3}>
                                            <div className="p-3 bg-success bg-opacity-10 rounded">
                                                <h3 className="text-success fw-bold m-0">{dailyStats.present}</h3>
                                                <small className="text-muted fw-bold">Present</small>
                                            </div>
                                        </Col>
                                        <Col xs={6} md={3}>
                                            <div className="p-3 bg-danger bg-opacity-10 rounded">
                                                <h3 className="text-danger fw-bold m-0">{dailyStats.absent}</h3>
                                                <small className="text-muted fw-bold">Absent</small>
                                            </div>
                                        </Col>
                                        <Col xs={6} md={3}>
                                            <div className="p-3 bg-warning bg-opacity-10 rounded">
                                                <h3 className="text-warning fw-bold m-0 text-dark">{dailyStats.late}</h3>
                                                <small className="text-muted fw-bold">Late</small>
                                            </div>
                                        </Col>
                                        <Col xs={6} md={3}>
                                            <div className="p-3 bg-secondary bg-opacity-10 rounded">
                                                <h3 className="text-secondary fw-bold m-0">{dailyStats.onLeave}</h3>
                                                <small className="text-muted fw-bold">On Leave</small>
                                            </div>
                                        </Col>
                                        <Col xs={12}>
                                            <small className="text-muted mt-2 d-block">Total Active Employees: {dailyStats.totalEmployees}</small>
                                        </Col>
                                    </Row>
                                </Card.Body>
                            </Card>
                        </Col>
                        <Col md={4}>
                            <Card className="shadow-sm border-0 h-100">
                                <Card.Header className="bg-white fw-bold"><FaUmbrellaBeach className="me-2 text-info" />Upcoming Holidays</Card.Header>
                                <Card.Body className="p-0">
                                    {holidays.length > 0 ? (
                                        <ul className="list-group list-group-flush">
                                            {holidays.map(holiday => (
                                                <li key={holiday._id} className="list-group-item d-flex justify-content-between align-items-center">
                                                    <span>{holiday.title}</span>
                                                    <Badge bg="info">{new Date(holiday.expiryDate || holiday.createdAt).toLocaleDateString()}</Badge>
                                                </li>
                                            ))}
                                        </ul>
                                    ) : (
                                        <div className="text-center p-3 text-muted">No upcoming holidays found</div>
                                    )}
                                </Card.Body>
                            </Card>
                        </Col>
                    </Row>
                )}

                {/* CLOCK IN/OUT ACTIONS (For Employees, Admins, HR - hidden only for SuperAdmin) */}
                {user?.role !== 'SuperAdmin' && (
                    <Row className="mb-4">
                        <Col md={12}>
                            <Card className="shadow-sm border-0 uiverse-card">
                                <Card.Body>
                                    <h5 className="mb-3">Today's Attendance</h5>
                                    <Row className="align-items-center">
                                        <Col md={4} className="text-center">
                                            <h6 className="text-muted">Clock In</h6>
                                            <h4 className={todayStatus?.attendance?.clockIn?.time ? "text-success" : "text-muted"}>
                                                {todayStatus?.attendance?.clockIn?.time ? new Date(todayStatus.attendance.clockIn.time).toLocaleTimeString() : "--:--:--"}
                                            </h4>
                                        </Col>
                                        <Col md={4} className="text-center">
                                            <h6 className="text-muted">Clock Out</h6>
                                            <h4 className={todayStatus?.attendance?.clockOut?.time ? "text-danger" : "text-muted"}>
                                                {todayStatus?.attendance?.clockOut?.time ? new Date(todayStatus.attendance.clockOut.time).toLocaleTimeString() : "--:--:--"}
                                            </h4>
                                        </Col>
                                        <Col md={4} className="text-center">
                                            <h6 className="text-muted">Status</h6>
                                            <Badge bg={getStatusBadge(todayStatus?.attendance?.status || 'Not Marked')}>
                                                {todayStatus?.attendance?.status || 'Not Marked'}
                                            </Badge>
                                        </Col>
                                    </Row>
                                    <div className="text-center mt-4">
                                        {!todayStatus?.isClockedIn ? (
                                            <Button variant="success" size="lg" onClick={handleClockIn} disabled={clockingIn}>
                                                {clockingIn ? <Spinner animation="border" size="sm" /> : <><FaSignInAlt className="me-2" />Clock In</>}
                                            </Button>
                                        ) : !todayStatus?.isClockedOut ? (
                                            <Button variant="danger" size="lg" onClick={handleClockOut} disabled={clockingOut}>
                                                {clockingOut ? <Spinner animation="border" size="sm" /> : <><FaSignOutAlt className="me-2" />Clock Out</>}
                                            </Button>
                                        ) : (
                                            <Alert variant="info" className="mb-0 d-inline-block">Attendance Completed!</Alert>
                                        )}
                                    </div>
                                </Card.Body>
                            </Card>
                        </Col>
                    </Row>
                )}

                {/* ATTENDANCE LOG TABLE (Shared but Data source differs) */}
                <Row>
                    <Col md={12}>
                        <Card className="shadow-sm border-0">
                            <Card.Header className="bg-transparent border-bottom d-flex justify-content-between align-items-center">
                                <h5 className="mb-0 fw-bold">
                                    <FaCalendarAlt className="me-2 text-primary" />
                                    {isAdminView && selectedEmployeeId ? "Employee Attendance Log" : "Recent Attendance"}
                                </h5>
                                {isAdminView && !selectedEmployeeId && <small className="text-muted">Select an employee above to view log</small>}
                            </Card.Header>
                            <Card.Body>
                                {monthlyAttendance.length > 0 ? (
                                    <div className="table-responsive">
                                        <table className="table table-hover">
                                            <thead>
                                                <tr>
                                                    <th>Date</th>
                                                    <th>Clock In</th>
                                                    <th>Clock Out</th>
                                                    <th>Work Hours</th>
                                                    <th>Status</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {monthlyAttendance.slice(0, 15).map((record) => (
                                                    <tr key={record._id}>
                                                        <td>{new Date(record.date).toLocaleDateString()}</td>
                                                        <td>{record.clockIn?.time ? new Date(record.clockIn.time).toLocaleTimeString() : '-'}</td>
                                                        <td>{record.clockOut?.time ? new Date(record.clockOut.time).toLocaleTimeString() : '-'}</td>
                                                        <td>{record.workHours ? `${record.workHours.toFixed(2)} hrs` : '-'}</td>
                                                        <td><Badge bg={getStatusBadge(record.status)}>{record.status}</Badge></td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                ) : (
                                    <div className="text-center py-4 text-muted">
                                        {isAdminView && !selectedEmployeeId ? "No employee selected" : "No attendance records found"}
                                    </div>
                                )}
                            </Card.Body>
                        </Card>
                    </Col>
                </Row>
            </motion.div>
        </Container>
    );
};

export default AttendanceDashboard;

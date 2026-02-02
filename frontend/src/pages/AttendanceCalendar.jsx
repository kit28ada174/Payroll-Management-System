import { useState, useEffect } from 'react';
import { Container, Card, Row, Col, Form, Badge } from 'react-bootstrap';
import Calendar from 'react-calendar';
import 'react-calendar/dist/Calendar.css';
import { FaCalendarAlt } from 'react-icons/fa';
import { getMyAttendance } from '../services/attendanceService';
import { showToast } from '../components/Toast';
import { useAuth } from '../context/AuthContext';

const AttendanceCalendar = () => {
    const [attendanceData, setAttendanceData] = useState([]);
    const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
    const [selectedDate, setSelectedDate] = useState(null);
    const [loading, setLoading] = useState(true);

    const { user } = useAuth();

    useEffect(() => {
        if (user && user.role === 'Employee') {
            fetchAttendance();
        } else {
            setLoading(false);
        }
    }, [selectedMonth, selectedYear, user]);

    const fetchAttendance = async () => {
        try {
            const data = await getMyAttendance(selectedMonth, selectedYear);
            setAttendanceData(data.attendance);
        } catch (error) {
            console.error('Error fetching attendance:', error);
            showToast('Failed to load attendance', 'danger');
        } finally {
            setLoading(false);
        }
    };

    if (user?.role === 'Admin' || user?.role === 'HR' || user?.role === 'SuperAdmin') {
        return (
            <Container className="mt-4">
                <h2 className="mb-4">
                    <FaCalendarAlt className="me-2" />
                    Attendance Calendar
                </h2>
                <div className="alert alert-info">
                    <strong>Administrator Notice:</strong> This calendar displays personal attendance records.
                    Since you are an Administrator/HR without an assigned shift, you do not have personal attendance logs.
                    <br /><br />
                    To view <strong>Employee Attendance</strong>, please visit the <a href="/attendance/report">Attendance Reports</a> page.
                </div>
            </Container>
        );
    }

    const getTileClassName = ({ date, view }) => {
        if (view === 'month') {
            const dateStr = date.toISOString().split('T')[0];
            const record = attendanceData.find(
                att => new Date(att.date).toISOString().split('T')[0] === dateStr
            );

            if (record) {
                switch (record.status) {
                    case 'Present':
                        return 'attendance-present';
                    case 'Absent':
                        return 'attendance-absent';
                    case 'Late':
                        return 'attendance-late';
                    case 'Half Day':
                        return 'attendance-halfday';
                    case 'On Leave':
                        return 'attendance-leave';
                    case 'Holiday':
                        return 'attendance-holiday';
                    default:
                        return '';
                }
            }
        }
        return '';
    };

    const getTileContent = ({ date, view }) => {
        if (view === 'month') {
            const dateStr = date.toISOString().split('T')[0];
            const record = attendanceData.find(
                att => new Date(att.date).toISOString().split('T')[0] === dateStr
            );

            if (record && record.workHours) {
                return <div className="attendance-hours">{record.workHours.toFixed(1)}h</div>;
            }
        }
        return null;
    };

    const handleDateClick = (date) => {
        const dateStr = date.toISOString().split('T')[0];
        const record = attendanceData.find(
            att => new Date(att.date).toISOString().split('T')[0] === dateStr
        );
        setSelectedDate(record);
    };

    return (
        <Container className="mt-4">
            <h2 className="mb-4">
                <FaCalendarAlt className="me-2" />
                Attendance Calendar
            </h2>

            <Row>
                <Col md={8}>
                    <Card className="shadow-sm">
                        <Card.Body>
                            <Row className="mb-3">
                                <Col md={6}>
                                    <Form.Select
                                        value={selectedMonth}
                                        onChange={(e) => setSelectedMonth(Number(e.target.value))}
                                    >
                                        {Array.from({ length: 12 }, (_, i) => (
                                            <option key={i + 1} value={i + 1}>
                                                {new Date(2024, i).toLocaleString('default', { month: 'long' })}
                                            </option>
                                        ))}
                                    </Form.Select>
                                </Col>
                                <Col md={6}>
                                    <Form.Select
                                        value={selectedYear}
                                        onChange={(e) => setSelectedYear(Number(e.target.value))}
                                    >
                                        {[2023, 2024, 2025, 2026].map(year => (
                                            <option key={year} value={year}>{year}</option>
                                        ))}
                                    </Form.Select>
                                </Col>
                            </Row>

                            {loading ? (
                                <div className="text-center py-5">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                </div>
                            ) : (
                                <div className="attendance-calendar-container">
                                    <Calendar
                                        value={new Date(selectedYear, selectedMonth - 1)}
                                        tileClassName={getTileClassName}
                                        tileContent={getTileContent}
                                        onClickDay={handleDateClick}
                                    />
                                </div>
                            )}
                        </Card.Body>
                    </Card>
                </Col>

                <Col md={4}>
                    <Card className="shadow-sm mb-3">
                        <Card.Header>
                            <h5 className="mb-0">Legend</h5>
                        </Card.Header>
                        <Card.Body>
                            <div className="mb-2">
                                <span className="badge attendance-present me-2">■</span>
                                <small>Present</small>
                            </div>
                            <div className="mb-2">
                                <span className="badge attendance-absent me-2">■</span>
                                <small>Absent</small>
                            </div>
                            <div className="mb-2">
                                <span className="badge attendance-late me-2">■</span>
                                <small>Late</small>
                            </div>
                            <div className="mb-2">
                                <span className="badge attendance-halfday me-2">■</span>
                                <small>Half Day</small>
                            </div>
                            <div className="mb-2">
                                <span className="badge attendance-leave me-2">■</span>
                                <small>On Leave</small>
                            </div>
                            <div className="mb-2">
                                <span className="badge attendance-holiday me-2">■</span>
                                <small>Holiday</small>
                            </div>
                        </Card.Body>
                    </Card>

                    {selectedDate && (
                        <Card className="shadow-sm">
                            <Card.Header>
                                <h5 className="mb-0">Selected Date Details</h5>
                            </Card.Header>
                            <Card.Body>
                                <p><strong>Date:</strong> {new Date(selectedDate.date).toLocaleDateString()}</p>
                                <p>
                                    <strong>Status:</strong>{' '}
                                    <span className={`badge ${selectedDate.status === 'Present' ? 'attendance-present' :
                                            selectedDate.status === 'Absent' ? 'attendance-absent' :
                                                selectedDate.status === 'Late' ? 'attendance-late' :
                                                    selectedDate.status === 'Half Day' ? 'attendance-halfday' :
                                                        selectedDate.status === 'On Leave' ? 'attendance-leave' :
                                                            selectedDate.status === 'Holiday' ? 'attendance-holiday' : 'bg-secondary'
                                        }`}>
                                        {selectedDate.status}
                                    </span>
                                </p>
                                {selectedDate.clockIn?.time && (
                                    <p><strong>Clock In:</strong> {new Date(selectedDate.clockIn.time).toLocaleTimeString()}</p>
                                )}
                                {selectedDate.clockOut?.time && (
                                    <p><strong>Clock Out:</strong> {new Date(selectedDate.clockOut.time).toLocaleTimeString()}</p>
                                )}
                                {selectedDate.workHours && (
                                    <p><strong>Work Hours:</strong> {selectedDate.workHours.toFixed(2)} hrs</p>
                                )}
                                {selectedDate.overtime > 0 && (
                                    <p><strong>Overtime:</strong> {selectedDate.overtime.toFixed(2)} hrs</p>
                                )}
                            </Card.Body>
                        </Card>
                    )}
                </Col>
            </Row>
        </Container>
    );
};

export default AttendanceCalendar;

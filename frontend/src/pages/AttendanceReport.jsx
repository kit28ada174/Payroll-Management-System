import { useState, useEffect } from 'react';
import { Container, Card, Row, Col, Form, Button, Table, Badge } from 'react-bootstrap';
import { FaFileExport, FaFilter } from 'react-icons/fa';
import { motion } from 'framer-motion';
import { getAttendanceReport } from '../services/attendanceService';
import { toast } from 'react-toastify';
import * as XLSX from 'xlsx';

const AttendanceReport = () => {
    const [report, setReport] = useState([]);
    const [loading, setLoading] = useState(false);
    const [filters, setFilters] = useState({
        startDate: new Date(new Date().setDate(1)).toISOString().split('T')[0],
        endDate: new Date().toISOString().split('T')[0],
        status: '',
        department: ''
    });

    const fetchReport = async () => {
        setLoading(true);
        try {
            const data = await getAttendanceReport(filters);
            setReport(data.attendance);
        } catch (error) {
            console.error('Error fetching report:', error);
            toast.error('Failed to load attendance report');
        } finally {
            setLoading(false);
        }
    };

    const handleExport = () => {
        const exportData = report.map(record => ({
            'Employee ID': record.employee?.employeeId,
            'Name': `${record.employee?.firstName} ${record.employee?.lastName}`,
            'Date': new Date(record.date).toLocaleDateString(),
            'Clock In': record.clockIn?.time ? new Date(record.clockIn.time).toLocaleTimeString() : '-',
            'Clock Out': record.clockOut?.time ? new Date(record.clockOut.time).toLocaleTimeString() : '-',
            'Work Hours': record.workHours ? record.workHours.toFixed(2) : '-',
            'Overtime': record.overtime ? record.overtime.toFixed(2) : '0',
            'Status': record.status
        }));

        const ws = XLSX.utils.json_to_sheet(exportData);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Attendance Report');
        XLSX.writeFile(wb, `Attendance_Report_${new Date().toISOString().split('T')[0]}.xlsx`);
        toast.success('Report exported successfully!');
    };

    const getStatusBadge = (status) => {
        const badges = {
            'Present': 'success',
            'Absent': 'danger',
            'Late': 'warning',
            'Half Day': 'info',
            'On Leave': 'secondary',
            'Holiday': 'primary'
        };
        return badges[status] || 'secondary';
    };

    return (
        <Container className="mt-4">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
            >
                <h2 className="mb-4">Attendance Report</h2>

                <Card className="shadow-sm mb-4">
                    <Card.Header>
                        <h5 className="mb-0">
                            <FaFilter className="me-2" />
                            Filters
                        </h5>
                    </Card.Header>
                    <Card.Body>
                        <Row>
                            <Col md={3}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Start Date</Form.Label>
                                    <Form.Control
                                        type="date"
                                        value={filters.startDate}
                                        onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={3}>
                                <Form.Group className="mb-3">
                                    <Form.Label>End Date</Form.Label>
                                    <Form.Control
                                        type="date"
                                        value={filters.endDate}
                                        onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={3}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Status</Form.Label>
                                    <Form.Select
                                        value={filters.status}
                                        onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                                    >
                                        <option value="">All</option>
                                        <option value="Present">Present</option>
                                        <option value="Absent">Absent</option>
                                        <option value="Late">Late</option>
                                        <option value="Half Day">Half Day</option>
                                        <option value="On Leave">On Leave</option>
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                            <Col md={3}>
                                <Form.Group className="mb-3">
                                    <Form.Label>&nbsp;</Form.Label>
                                    <div className="d-grid gap-2">
                                        <Button variant="primary" onClick={fetchReport} disabled={loading}>
                                            {loading ? 'Loading...' : 'Generate Report'}
                                        </Button>
                                    </div>
                                </Form.Group>
                            </Col>
                        </Row>
                    </Card.Body>
                </Card>

                {report.length > 0 && (
                    <>
                        <div className="d-flex justify-content-between align-items-center mb-3">
                            <h5>Report Results ({report.length} records)</h5>
                            <Button variant="success" onClick={handleExport}>
                                <FaFileExport className="me-2" />
                                Export to Excel
                            </Button>
                        </div>

                        <Card className="shadow-sm">
                            <Card.Body>
                                <div className="table-responsive">
                                    <Table hover>
                                        <thead>
                                            <tr>
                                                <th>Employee</th>
                                                <th>Date</th>
                                                <th>Clock In</th>
                                                <th>Clock Out</th>
                                                <th>Work Hours</th>
                                                <th>Overtime</th>
                                                <th>Status</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {report.map((record) => (
                                                <tr key={record._id}>
                                                    <td>
                                                        {record.employee?.firstName} {record.employee?.lastName}
                                                        <br />
                                                        <small className="text-muted">{record.employee?.employeeId}</small>
                                                    </td>
                                                    <td>{new Date(record.date).toLocaleDateString()}</td>
                                                    <td>
                                                        {record.clockIn?.time
                                                            ? new Date(record.clockIn.time).toLocaleTimeString()
                                                            : '-'}
                                                    </td>
                                                    <td>
                                                        {record.clockOut?.time
                                                            ? new Date(record.clockOut.time).toLocaleTimeString()
                                                            : '-'}
                                                    </td>
                                                    <td>{record.workHours ? `${record.workHours.toFixed(2)} hrs` : '-'}</td>
                                                    <td>
                                                        {record.overtime > 0 ? (
                                                            <Badge bg="info">{record.overtime.toFixed(2)} hrs</Badge>
                                                        ) : (
                                                            '-'
                                                        )}
                                                    </td>
                                                    <td>
                                                        <Badge bg={getStatusBadge(record.status)}>{record.status}</Badge>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </Table>
                                </div>
                            </Card.Body>
                        </Card>
                    </>
                )}
            </motion.div>
        </Container>
    );
};

export default AttendanceReport;

import { useState, useEffect, useContext } from 'react';
import { Container, Row, Col, Card, ProgressBar } from 'react-bootstrap';
import { FaCalendarAlt } from 'react-icons/fa';
import { motion } from 'framer-motion';
import { getLeaveBalance } from '../services/leaveService';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';
import api from '../utils/api';

const LeaveBalance = () => {
    const { user } = useAuth();
    const [balance, setBalance] = useState(null);
    const [loading, setLoading] = useState(true);

    // For Admin/HR/SuperAdmin
    const [employees, setEmployees] = useState([]);
    const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
    const isAdminView = ['Admin', 'HR', 'SuperAdmin'].includes(user?.role);

    useEffect(() => {
        if (isAdminView) {
            fetchEmployees();
        } else {
            // For regular employees
            // Handle different user object structures (login response vs local storage)
            const empId = user?.employee?._id || user?.employee?.id || user?.id || user?._id;
            if (empId) {
                fetchBalance(empId);
            } else {
                setLoading(false);
            }
        }
    }, [user, isAdminView]);

    // Fetch balance when selected employee changes (for admins)
    useEffect(() => {
        if (selectedEmployeeId) {
            fetchBalance(selectedEmployeeId);
        }
    }, [selectedEmployeeId]);

    const fetchEmployees = async () => {
        try {
            // Fetch all employees for selection
            const response = await api.get('/employees?limit=1000');
            setEmployees(response.data.employees);

            // Default to first employee or self if possible
            if (response.data.employees.length > 0) {
                setSelectedEmployeeId(response.data.employees[0]._id);
            } else {
                setLoading(false); // Stop loading if no employees found
            }
        } catch (error) {
            console.error('Error fetching employees:', error);
            // toast.error('Failed to load employee list');
            setLoading(false);
        }
    };

    const fetchBalance = async (empId) => {
        if (!empId) {
            setLoading(false);
            return;
        }
        setLoading(true);
        try {
            const data = await getLeaveBalance(empId, new Date().getFullYear());
            setBalance(data.leaveBalance);
        } catch (error) {
            console.error('Error fetching balance:', error);
            // toast.error('Failed to load leave balance');
            setBalance(null);
        } finally {
            setLoading(false);
        }
    };

    const getLeaveTypeColor = (type) => {
        const colors = {
            casual: 'primary',
            sick: 'danger',
            earned: 'success',
            maternity: 'info',
            paternity: 'warning',
            unpaid: 'secondary',
            compensatory: 'dark'
        };
        return colors[type] || 'primary';
    };

    const getProgressVariant = (available, total) => {
        const percentage = (available / total) * 100;
        if (percentage > 50) return 'success';
        if (percentage > 25) return 'warning';
        return 'danger';
    };

    if (loading && !balance && !isAdminView) {
        return (
            <Container className="mt-4 text-center">
                <div className="spinner-border text-primary" role="status">
                    <span className="visually-hidden">Loading...</span>
                </div>
            </Container>
        );
    }

    return (
        <Container className="mt-4">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
            >
                <div className="d-flex justify-content-between align-items-center mb-4">
                    <div>
                        <h2 className="mb-0">
                            <FaCalendarAlt className="me-2" />
                            Leave Balance
                        </h2>
                        <small className="text-muted">Year: {new Date().getFullYear()}</small>
                    </div>

                    {isAdminView ? (
                        <Card className="shadow-sm border-0" style={{ minWidth: '350px' }}>
                            <Card.Body className="py-2 px-3">
                                <label className="small text-muted fw-bold mb-1">Viewing Balance For:</label>
                                <select
                                    className="form-select form-select-sm"
                                    value={selectedEmployeeId}
                                    onChange={(e) => setSelectedEmployeeId(e.target.value)}
                                >
                                    <option value="">-- Select Employee --</option>
                                    {employees.map(emp => (
                                        <option key={emp._id} value={emp._id}>
                                            {emp.firstName} {emp.lastName} ({emp.employeeId})
                                        </option>
                                    ))}
                                </select>
                            </Card.Body>
                        </Card>
                    ) : (
                        <div className="text-end">
                            <h5 className="mb-0 text-primary">{user?.name}</h5>
                            <small className="text-muted">Employee ID: {user?.employee?.employeeId}</small>
                        </div>
                    )}
                </div>

                {loading && (
                    <div className="text-center py-5">
                        <div className="spinner-border text-primary" role="status">
                            <span className="visually-hidden">Loading...</span>
                        </div>
                        <p className="mt-2 text-muted">Loading leave data...</p>
                    </div>
                )}

                {!loading && !balance && (
                    <div className="text-center py-5">
                        <div className="alert alert-info d-inline-block px-4">
                            Please select an employee to view their leave balance.
                        </div>
                    </div>
                )}

                {!loading && balance && (
                    <Row>
                        {Object.entries(balance)
                            .filter(([key]) =>
                                !['_id', 'employee', 'year', 'carryForward', 'lastUpdated', 'createdAt', 'updatedAt', '__v'].includes(key)
                            )
                            .map(([type, data]) => {
                                const total = data.total || 0;
                                const used = data.used || 0;
                                const available = data.available || 0;
                                const percentage = total > 0 ? Math.round((used / total) * 100) : 0;

                                return (
                                    <Col md={6} lg={4} key={type} className="mb-4">
                                        <Card className={`shadow-sm border-${getLeaveTypeColor(type)} h-100`}>
                                            <Card.Header className={`bg-${getLeaveTypeColor(type)} text-white d-flex justify-content-between align-items-center`}>
                                                <h5 className="mb-0 text-capitalize">{type}</h5>
                                                <span className="badge bg-white text-dark opacity-75">{available} LEFT</span>
                                            </Card.Header>
                                            <Card.Body>
                                                <Row className="text-center mb-3">
                                                    <Col xs={4}>
                                                        <h3 className="text-primary mb-0">{total}</h3>
                                                        <small className="text-muted fw-bold" style={{ fontSize: '0.75rem' }}>TOTAL</small>
                                                    </Col>
                                                    <Col xs={4}>
                                                        <h3 className="text-danger mb-0">{used}</h3>
                                                        <small className="text-muted fw-bold" style={{ fontSize: '0.75rem' }}>USED</small>
                                                    </Col>
                                                    <Col xs={4}>
                                                        <h3 className="text-success mb-0">{available}</h3>
                                                        <small className="text-muted fw-bold" style={{ fontSize: '0.75rem' }}>AVAIL</small>
                                                    </Col>
                                                </Row>

                                                <div className="mb-2">
                                                    <div className="d-flex justify-content-between mb-1">
                                                        <small className="fw-bold text-muted">Usage</small>
                                                        <small className="fw-bold text-primary">{percentage}%</small>
                                                    </div>
                                                    <ProgressBar
                                                        now={percentage}
                                                        variant={getProgressVariant(available, total)}
                                                        style={{ height: '8px' }}
                                                    />
                                                </div>

                                                {data.available < 3 && data.available > 0 && (
                                                    <div className="alert alert-warning py-2 px-2 mb-0 mt-3">
                                                        <small>⚠️ Low balance remaining</small>
                                                    </div>
                                                )}

                                                {data.available === 0 && (
                                                    <div className="alert alert-danger py-2 px-2 mb-0 mt-3">
                                                        <small>❌ No leaves available</small>
                                                    </div>
                                                )}
                                            </Card.Body>
                                        </Card>
                                    </Col>
                                );
                            })}
                    </Row>
                )}

                {!loading && balance?.carryForward && (
                    <Card className="shadow-sm mt-4">
                        <Card.Header className="bg-info text-white">
                            <h5 className="mb-0">Carry Forward from Previous Year</h5>
                        </Card.Header>
                        <Card.Body>
                            <Row>
                                {balance.carryForward.casual > 0 && (
                                    <Col md={6}>
                                        <p className="mb-2">
                                            <strong>Casual Leave:</strong> {balance.carryForward.casual} days
                                        </p>
                                    </Col>
                                )}
                                {balance.carryForward.earned > 0 && (
                                    <Col md={6}>
                                        <p className="mb-2">
                                            <strong>Earned Leave:</strong> {balance.carryForward.earned} days
                                        </p>
                                    </Col>
                                )}
                                {balance.carryForward.casual === 0 && balance.carryForward.earned === 0 && (
                                    <Col md={12}>
                                        <p className="text-muted mb-0">No carry forward leaves</p>
                                    </Col>
                                )}
                            </Row>
                        </Card.Body>
                    </Card>
                )}
            </motion.div>
        </Container>
    );
};

export default LeaveBalance;

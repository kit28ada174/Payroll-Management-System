import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Button } from 'react-bootstrap';
import { FaUsers, FaMoneyBillWave, FaExclamationTriangle, FaUserPlus } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import StatCard from '../components/StatCard';
import SkeletonLoader from '../components/SkeletonLoader';
import api from '../utils/api';

const HRDashboard = () => {
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        fetchDashboardData();
    }, []);

    const fetchDashboardData = async () => {
        try {
            const response = await api.get('/dashboard/hr');
            setStats(response.data);
        } catch (error) {
            console.error('Error fetching dashboard data:', error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <Container fluid className="p-4">
                <SkeletonLoader type="card" rows={4} />
            </Container>
        );
    }

    return (
        <Container fluid className="p-4">
            <div className="d-flex justify-content-between align-items-center mb-4">
                <h2 className="fw-bold">HR Dashboard</h2>
                <Button variant="primary" onClick={() => navigate('/employees')}>
                    <FaUserPlus className="me-2" /> Add Employee
                </Button>
            </div>

            {/* Stats Cards */}
            <Row className="g-4 mb-4">
                <Col md={6} lg={3}>
                    <StatCard
                        title="Active Employees"
                        value={stats?.activeEmployees || 0}
                        icon={<FaUsers size={24} className="text-primary" />}
                        color="primary"
                    />
                </Col>
                <Col md={6} lg={3}>
                    <StatCard
                        title="Pending Payrolls"
                        value={stats?.pendingPayrolls || 0}
                        icon={<FaMoneyBillWave size={24} className="text-warning" />}
                        color="warning"
                    />
                </Col>
                <Col md={6} lg={3}>
                    <StatCard
                        title="Without Salary"
                        value={stats?.employeesWithoutSalary || 0}
                        icon={<FaExclamationTriangle size={24} className="text-danger" />}
                        color="danger"
                    />
                </Col>
                <Col md={6} lg={3}>
                    <StatCard
                        title="New This Month"
                        value={stats?.recentEmployees || 0}
                        icon={<FaUserPlus size={24} className="text-success" />}
                        color="success"
                    />
                </Col>
            </Row>

            {/* Quick Actions */}
            <Row className="g-4 mb-4">
                <Col md={6} lg={3}>
                    <Card className="h-100 border-0 shadow-sm cursor-pointer" onClick={() => navigate('/employees')}>
                        <Card.Body className="text-center">
                            <FaUsers size={40} className="text-primary mb-3" />
                            <h5>Manage Employees</h5>
                            <p className="text-muted small">View and manage all employees</p>
                        </Card.Body>
                    </Card>
                </Col>
                <Col md={6} lg={3}>
                    <Card className="h-100 border-0 shadow-sm cursor-pointer" onClick={() => navigate('/salary')}>
                        <Card.Body className="text-center">
                            <FaMoneyBillWave size={40} className="text-success mb-3" />
                            <h5>Salary Management</h5>
                            <p className="text-muted small">Configure salary structures</p>
                        </Card.Body>
                    </Card>
                </Col>
                <Col md={6} lg={3}>
                    <Card className="h-100 border-0 shadow-sm cursor-pointer" onClick={() => navigate('/payroll')}>
                        <Card.Body className="text-center">
                            <FaMoneyBillWave size={40} className="text-info mb-3" />
                            <h5>Generate Payroll</h5>
                            <p className="text-muted small">Process monthly payroll</p>
                        </Card.Body>
                    </Card>
                </Col>
                <Col md={6} lg={3}>
                    <Card className="h-100 border-0 shadow-sm cursor-pointer" onClick={() => navigate('/reports')}>
                        <Card.Body className="text-center">
                            <FaUsers size={40} className="text-warning mb-3" />
                            <h5>View Reports</h5>
                            <p className="text-muted small">Analytics and insights</p>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>

            {/* Department Stats */}
            <Row>
                <Col>
                    <Card>
                        <Card.Body>
                            <h5 className="mb-3">Department Overview</h5>
                            <Row>
                                {stats?.departmentStats?.map((dept, index) => (
                                    <Col md={4} key={index} className="mb-3">
                                        <div className="p-3 bg-light rounded">
                                            <div className="d-flex justify-content-between align-items-center mb-2">
                                                <span className="fw-semibold">{dept._id}</span>
                                                <span className="badge bg-primary">{dept.count}</span>
                                            </div>
                                            <div className="progress" style={{ height: '6px' }}>
                                                <div
                                                    className="progress-bar"
                                                    style={{ width: `${(dept.count / stats.activeEmployees) * 100}%` }}
                                                ></div>
                                            </div>
                                        </div>
                                    </Col>
                                ))}
                            </Row>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>
        </Container>
    );
};

export default HRDashboard;

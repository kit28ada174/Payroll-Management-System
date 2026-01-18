import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card } from 'react-bootstrap';
import { FaUsers, FaBuilding, FaMoneyBillWave, FaChartLine } from 'react-icons/fa';
import { Line, Doughnut } from 'react-chartjs-2';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
    ArcElement
} from 'chart.js';
import StatCard from '../components/StatCard';
import SkeletonLoader from '../components/SkeletonLoader';
import api from '../utils/api';
import { formatCurrency, getMonthName } from '../utils/helpers';

ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
    ArcElement
);

const AdminDashboard = () => {
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchDashboardData();
    }, []);

    const fetchDashboardData = async () => {
        try {
            const response = await api.get('/dashboard/admin');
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

    // Prepare chart data
    const trendLabels = stats?.payrollTrends?.map(t =>
        `${getMonthName(t._id.month)} ${t._id.year}`
    ) || [];

    const trendData = stats?.payrollTrends?.map(t => t.total) || [];

    const lineChartData = {
        labels: trendLabels,
        datasets: [
            {
                label: 'Monthly Payroll',
                data: trendData,
                borderColor: 'rgb(99, 102, 241)',
                backgroundColor: 'rgba(99, 102, 241, 0.1)',
                tension: 0.4
            }
        ]
    };

    const deptLabels = stats?.departments?.map(d => d._id) || [];
    const deptData = stats?.departments?.map(d => d.count) || [];

    const doughnutData = {
        labels: deptLabels,
        datasets: [
            {
                data: deptData,
                backgroundColor: [
                    '#6366f1', '#8b5cf6', '#ec4899', '#f59e0b',
                    '#10b981', '#3b82f6', '#ef4444'
                ]
            }
        ]
    };

    return (
        <Container fluid className="p-4">
            <h2 className="mb-4 fw-bold">Admin Dashboard</h2>

            {/* Stats Cards */}
            <Row className="g-4 mb-4">
                <Col md={6} lg={3}>
                    <StatCard
                        title="Total Employees"
                        value={stats?.totalEmployees || 0}
                        icon={<FaUsers size={24} className="text-primary" />}
                        color="primary"
                    />
                </Col>
                <Col md={6} lg={3}>
                    <StatCard
                        title="Departments"
                        value={stats?.departments?.length || 0}
                        icon={<FaBuilding size={24} className="text-info" />}
                        color="info"
                    />
                </Col>
                <Col md={6} lg={3}>
                    <StatCard
                        title="Monthly Payroll"
                        value={formatCurrency(stats?.monthlyPayroll?.total || 0)}
                        icon={<FaMoneyBillWave size={24} className="text-success" />}
                        color="success"
                    />
                </Col>
                <Col md={6} lg={3}>
                    <StatCard
                        title="Payroll Count"
                        value={stats?.monthlyPayroll?.count || 0}
                        icon={<FaChartLine size={24} className="text-warning" />}
                        color="warning"
                    />
                </Col>
            </Row>

            {/* Charts */}
            <Row className="g-4">
                <Col lg={8}>
                    <Card className="h-100">
                        <Card.Body>
                            <h5 className="mb-3">Payroll Trends (Last 6 Months)</h5>
                            <Line data={lineChartData} options={{ responsive: true, maintainAspectRatio: true }} />
                        </Card.Body>
                    </Card>
                </Col>
                <Col lg={4}>
                    <Card className="h-100">
                        <Card.Body>
                            <h5 className="mb-3">Department Distribution</h5>
                            <Doughnut data={doughnutData} options={{ responsive: true, maintainAspectRatio: true }} />
                        </Card.Body>
                    </Card>
                </Col>
            </Row>

            {/* Recent Activity */}
            <Row className="mt-4">
                <Col>
                    <Card>
                        <Card.Body>
                            <h5 className="mb-3">Quick Stats</h5>
                            <Row>
                                {stats?.departments?.map((dept, index) => (
                                    <Col md={4} key={index} className="mb-3">
                                        <div className="d-flex justify-content-between align-items-center p-3 bg-light rounded">
                                            <span className="fw-semibold">{dept._id}</span>
                                            <span className="badge bg-primary">{dept.count} employees</span>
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

export default AdminDashboard;

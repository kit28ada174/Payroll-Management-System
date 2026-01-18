import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card } from 'react-bootstrap';
import { Doughnut, Bar } from 'react-chartjs-2';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    ArcElement,
    Title,
    Tooltip,
    Legend
} from 'chart.js';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import SkeletonLoader from '../components/SkeletonLoader';
import { formatCurrency } from '../utils/helpers';

ChartJS.register(
    CategoryScale,
    LinearScale,
    BarElement,
    ArcElement,
    Title,
    Tooltip,
    Legend
);

const MySalary = () => {
    const [salary, setSalary] = useState(null);
    const [loading, setLoading] = useState(true);
    const { user } = useAuth();

    useEffect(() => {
        const empId = user?.employee?._id || user?.employee?.id || user?.id || user?._id;
        if (empId) {
            fetchSalary(empId);
        } else {
            setLoading(false);
        }
    }, [user]);

    const fetchSalary = async (empId) => {
        try {
            const response = await api.get(`/salary/${empId}`);
            setSalary(response.data);
        } catch (error) {
            console.error('Error fetching salary:', error);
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

    if (!salary) {
        return (
            <Container fluid className="p-4">
                <Card>
                    <Card.Body className="text-center p-5">
                        <h4>No Salary Structure Configured</h4>
                        <p className="text-muted">Please contact HR to configure your salary structure.</p>
                    </Card.Body>
                </Card>
            </Container>
        );
    }

    const earningsData = {
        labels: ['Basic Salary', 'HRA', 'Allowances', 'Bonus'],
        datasets: [{
            data: [salary.basicSalary, salary.hra, salary.allowances, salary.bonus],
            backgroundColor: ['#6366f1', '#8b5cf6', '#ec4899', '#10b981']
        }]
    };

    const deductionsData = {
        labels: ['PF', 'Professional Tax', 'Income Tax', 'Other'],
        datasets: [{
            data: [
                salary.providentFund,
                salary.professionalTax,
                salary.incomeTax,
                salary.otherDeductions
            ],
            backgroundColor: ['#ef4444', '#f59e0b', '#f97316', '#dc2626']
        }]
    };

    const comparisonData = {
        labels: ['Gross', 'Deductions', 'Net'],
        datasets: [{
            label: 'Amount',
            data: [salary.grossSalary, salary.totalDeductions, salary.netSalary],
            backgroundColor: ['#10b981', '#ef4444', '#6366f1']
        }]
    };

    return (
        <Container fluid className="p-4">
            <h2 className="mb-4 fw-bold">My Salary Structure</h2>

            {/* Summary Cards */}
            <Row className="mb-4">
                <Col md={4}>
                    <Card className="border-0 shadow-sm h-100">
                        <Card.Body>
                            <h6 className="text-muted mb-2">Gross Salary</h6>
                            <h3 className="text-success mb-0">{formatCurrency(salary.grossSalary)}</h3>
                            <small className="text-muted">Per Month</small>
                        </Card.Body>
                    </Card>
                </Col>
                <Col md={4}>
                    <Card className="border-0 shadow-sm h-100">
                        <Card.Body>
                            <h6 className="text-muted mb-2">Total Deductions</h6>
                            <h3 className="text-danger mb-0">{formatCurrency(salary.totalDeductions)}</h3>
                            <small className="text-muted">Per Month</small>
                        </Card.Body>
                    </Card>
                </Col>
                <Col md={4}>
                    <Card className="border-0 shadow-sm h-100">
                        <Card.Body>
                            <h6 className="text-muted mb-2">Net Salary</h6>
                            <h3 className="text-primary mb-0">{formatCurrency(salary.netSalary)}</h3>
                            <small className="text-muted">Take Home</small>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>

            {/* Charts */}
            <Row className="mb-4">
                <Col lg={6}>
                    <Card className="h-100">
                        <Card.Body>
                            <h5 className="mb-3">Earnings Breakdown</h5>
                            <Doughnut data={earningsData} options={{ responsive: true, maintainAspectRatio: true }} />
                            <div className="mt-3">
                                <div className="d-flex justify-content-between mb-2">
                                    <span>Basic Salary:</span>
                                    <strong>{formatCurrency(salary.basicSalary)}</strong>
                                </div>
                                <div className="d-flex justify-content-between mb-2">
                                    <span>HRA:</span>
                                    <strong>{formatCurrency(salary.hra)}</strong>
                                </div>
                                <div className="d-flex justify-content-between mb-2">
                                    <span>Allowances:</span>
                                    <strong>{formatCurrency(salary.allowances)}</strong>
                                </div>
                                <div className="d-flex justify-content-between">
                                    <span>Bonus:</span>
                                    <strong>{formatCurrency(salary.bonus)}</strong>
                                </div>
                            </div>
                        </Card.Body>
                    </Card>
                </Col>
                <Col lg={6}>
                    <Card className="h-100">
                        <Card.Body>
                            <h5 className="mb-3">Deductions Breakdown</h5>
                            <Doughnut data={deductionsData} options={{ responsive: true, maintainAspectRatio: true }} />
                            <div className="mt-3">
                                <div className="d-flex justify-content-between mb-2">
                                    <span>Provident Fund:</span>
                                    <strong>{formatCurrency(salary.providentFund)}</strong>
                                </div>
                                <div className="d-flex justify-content-between mb-2">
                                    <span>Professional Tax:</span>
                                    <strong>{formatCurrency(salary.professionalTax)}</strong>
                                </div>
                                <div className="d-flex justify-content-between mb-2">
                                    <span>Income Tax:</span>
                                    <strong>{formatCurrency(salary.incomeTax)}</strong>
                                </div>
                                <div className="d-flex justify-content-between">
                                    <span>Other Deductions:</span>
                                    <strong>{formatCurrency(salary.otherDeductions)}</strong>
                                </div>
                            </div>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>

            {/* Comparison Chart */}
            <Row>
                <Col>
                    <Card>
                        <Card.Body>
                            <h5 className="mb-3">Salary Comparison</h5>
                            <Bar data={comparisonData} options={{ responsive: true, maintainAspectRatio: true }} />
                        </Card.Body>
                    </Card>
                </Col>
            </Row>
        </Container>
    );
};

export default MySalary;

import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Form, Button, Table, Badge, ProgressBar, Alert } from 'react-bootstrap';
import { FaPlay, FaCheck, FaLock, FaDownload } from 'react-icons/fa';
import api from '../utils/api';
import SkeletonLoader from '../components/SkeletonLoader';
import { showToast } from '../components/Toast';
import { formatCurrency, getMonthName, getStatusColor } from '../utils/helpers';

const PayrollManagement = () => {
    const [month, setMonth] = useState(new Date().getMonth() + 1);
    const [year, setYear] = useState(new Date().getFullYear());
    const [payrolls, setPayrolls] = useState([]);
    const [loading, setLoading] = useState(false);
    const [generating, setGenerating] = useState(false);
    const [progress, setProgress] = useState(0);

    useEffect(() => {
        fetchPayrolls();
    }, [month, year]);

    const fetchPayrolls = async () => {
        try {
            setLoading(true);
            const response = await api.get('/payroll', {
                params: { month, year, limit: 100 }
            });
            setPayrolls(response.data.payrolls);
        } catch (error) {
            showToast('Error fetching payrolls', 'danger');
        } finally {
            setLoading(false);
        }
    };

    const handleGeneratePayroll = async () => {
        if (window.confirm(`Generate payroll for ${getMonthName(month)} ${year}?`)) {
            try {
                setGenerating(true);
                setProgress(0);

                // Simulate progress
                const progressInterval = setInterval(() => {
                    setProgress(prev => Math.min(prev + 10, 90));
                }, 200);

                const response = await api.post('/payroll/generate', { month, year });

                clearInterval(progressInterval);
                setProgress(100);

                const { results } = response.data;
                showToast(
                    `Payroll generated! Success: ${results.success.length}, Failed: ${results.failed.length}`,
                    results.failed.length === 0 ? 'success' : 'warning'
                );

                setTimeout(() => {
                    setGenerating(false);
                    setProgress(0);
                    fetchPayrolls();
                }, 1000);
            } catch (error) {
                setGenerating(false);
                setProgress(0);
                showToast(error.response?.data?.message || 'Error generating payroll', 'danger');
            }
        }
    };

    const handleApprove = async (id) => {
        try {
            await api.put(`/payroll/${id}/approve`);
            showToast('Payroll approved successfully', 'success');
            fetchPayrolls();
        } catch (error) {
            showToast('Error approving payroll', 'danger');
        }
    };

    const handleLock = async (id) => {
        if (window.confirm('Lock this payroll? This action cannot be undone.')) {
            try {
                await api.put(`/payroll/${id}/lock`);
                showToast('Payroll locked successfully', 'success');
                fetchPayrolls();
            } catch (error) {
                showToast(error.response?.data?.message || 'Error locking payroll', 'danger');
            }
        }
    };

    const handleDownloadPayslip = async (id) => {
        try {
            const response = await api.get(`/payroll/${id}/payslip`, {
                responseType: 'blob'
            });

            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `payslip_${id}.pdf`);
            document.body.appendChild(link);
            link.click();
            link.remove();

            showToast('Payslip downloaded successfully', 'success');
        } catch (error) {
            showToast('Error downloading payslip', 'danger');
        }
    };

    const totalGross = payrolls.reduce((sum, p) => sum + p.grossSalary, 0);
    const totalNet = payrolls.reduce((sum, p) => sum + p.netSalary, 0);
    const totalDeductions = payrolls.reduce((sum, p) => sum + p.totalDeductions, 0);

    return (
        <Container fluid className="p-4">
            <Row className="mb-4">
                <Col>
                    <h2 className="fw-bold">Payroll Management</h2>
                    <p className="text-muted">Generate and manage monthly payroll</p>
                </Col>
            </Row>

            {/* Payroll Generation */}
            <Card className="mb-4">
                <Card.Body>
                    <h5 className="mb-3">Generate Payroll</h5>
                    <Row className="align-items-end">
                        <Col md={3}>
                            <Form.Group>
                                <Form.Label>Month</Form.Label>
                                <Form.Select value={month} onChange={(e) => setMonth(parseInt(e.target.value))}>
                                    {[...Array(12)].map((_, i) => (
                                        <option key={i + 1} value={i + 1}>
                                            {getMonthName(i + 1)}
                                        </option>
                                    ))}
                                </Form.Select>
                            </Form.Group>
                        </Col>
                        <Col md={3}>
                            <Form.Group>
                                <Form.Label>Year</Form.Label>
                                <Form.Select value={year} onChange={(e) => setYear(parseInt(e.target.value))}>
                                    {[2024, 2025, 2026].map(y => (
                                        <option key={y} value={y}>{y}</option>
                                    ))}
                                </Form.Select>
                            </Form.Group>
                        </Col>
                        <Col md={3}>
                            <Button
                                variant="primary"
                                onClick={handleGeneratePayroll}
                                disabled={generating}
                            >
                                <FaPlay className="me-2" />
                                {generating ? 'Generating...' : 'Generate Payroll'}
                            </Button>
                        </Col>
                    </Row>

                    {generating && (
                        <div className="mt-3">
                            <ProgressBar now={progress} label={`${progress}%`} animated />
                            <p className="text-muted mt-2 small">Processing payroll for all active employees...</p>
                        </div>
                    )}
                </Card.Body>
            </Card>

            {/* Summary Cards */}
            {payrolls.length > 0 && (
                <Row className="mb-4">
                    <Col md={4}>
                        <Card className="border-0 shadow-sm">
                            <Card.Body>
                                <h6 className="text-muted mb-2">Total Gross Salary</h6>
                                <h4 className="text-success mb-0">{formatCurrency(totalGross)}</h4>
                            </Card.Body>
                        </Card>
                    </Col>
                    <Col md={4}>
                        <Card className="border-0 shadow-sm">
                            <Card.Body>
                                <h6 className="text-muted mb-2">Total Deductions</h6>
                                <h4 className="text-danger mb-0">{formatCurrency(totalDeductions)}</h4>
                            </Card.Body>
                        </Card>
                    </Col>
                    <Col md={4}>
                        <Card className="border-0 shadow-sm">
                            <Card.Body>
                                <h6 className="text-muted mb-2">Total Net Salary</h6>
                                <h4 className="text-primary mb-0">{formatCurrency(totalNet)}</h4>
                            </Card.Body>
                        </Card>
                    </Col>
                </Row>
            )}

            {/* Payroll Table */}
            <Card>
                <Card.Body>
                    <h5 className="mb-3">
                        Payroll Records - {getMonthName(month)} {year}
                    </h5>
                    {loading ? (
                        <SkeletonLoader type="table" rows={10} />
                    ) : payrolls.length === 0 ? (
                        <Alert variant="info">
                            No payroll records found for {getMonthName(month)} {year}. Click "Generate Payroll" to create records.
                        </Alert>
                    ) : (
                        <Table responsive hover>
                            <thead>
                                <tr>
                                    <th>Employee</th>
                                    <th>Employee ID</th>
                                    <th>Department</th>
                                    <th>Gross</th>
                                    <th>Deductions</th>
                                    <th>Net Pay</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {payrolls.map((payroll) => (
                                    <tr key={payroll._id}>
                                        <td>
                                            {payroll.employee?.firstName} {payroll.employee?.lastName}
                                        </td>
                                        <td><strong>{payroll.employee?.employeeId}</strong></td>
                                        <td>{payroll.employee?.department}</td>
                                        <td>{formatCurrency(payroll.grossSalary)}</td>
                                        <td>{formatCurrency(payroll.totalDeductions)}</td>
                                        <td><strong>{formatCurrency(payroll.netSalary)}</strong></td>
                                        <td>
                                            <Badge bg={getStatusColor(payroll.status)}>
                                                {payroll.status}
                                            </Badge>
                                        </td>
                                        <td>
                                            {payroll.status === 'Pending' && (
                                                <Button
                                                    size="sm"
                                                    variant="outline-success"
                                                    className="me-2"
                                                    onClick={() => handleApprove(payroll._id)}
                                                >
                                                    <FaCheck className="me-1" /> Approve
                                                </Button>
                                            )}
                                            {payroll.status === 'Approved' && (
                                                <Button
                                                    size="sm"
                                                    variant="outline-info"
                                                    className="me-2"
                                                    onClick={() => handleLock(payroll._id)}
                                                >
                                                    <FaLock className="me-1" /> Lock
                                                </Button>
                                            )}
                                            {(payroll.status === 'Approved' || payroll.status === 'Locked') && (
                                                <Button
                                                    size="sm"
                                                    variant="outline-primary"
                                                    onClick={() => handleDownloadPayslip(payroll._id)}
                                                >
                                                    <FaDownload className="me-1" /> Payslip
                                                </Button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </Table>
                    )}
                </Card.Body>
            </Card>
        </Container>
    );
};

export default PayrollManagement;

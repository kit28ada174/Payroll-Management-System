import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Table, Button, Form, Badge } from 'react-bootstrap';
import { motion } from 'framer-motion';
import { FaDownload, FaFilter, FaChartLine, FaFileInvoiceDollar } from 'react-icons/fa';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import SkeletonLoader from '../components/SkeletonLoader';
import { showToast } from '../components/Toast';
import { formatCurrency, getMonthName, getStatusColor } from '../utils/helpers';

const MyPayslips = () => {
    const [payslips, setPayslips] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filterYear, setFilterYear] = useState(new Date().getFullYear());
    const { user } = useAuth();

    useEffect(() => {
        if (user?.employee?._id) {
            fetchPayslips();
        }
    }, [user, filterYear]);

    const fetchPayslips = async () => {
        if (!user?.employee?._id) {
            setLoading(false);
            return;
        }

        try {
            setLoading(true);
            const response = await api.get('/payroll', {
                params: {
                    employeeId: user.employee._id,
                    year: filterYear,
                    limit: 100
                }
            });
            setPayslips(response.data.payrolls || []);
        } catch (error) {
            console.error('Payslip fetch error:', error);
            showToast('Error fetching payslips. Please try again later.', 'danger');
        } finally {
            setLoading(false);
        }
    };

    const handleDownload = async (payrollId) => {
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

    const ytdEarnings = payslips
        .filter(p => p.status === 'Approved' || p.status === 'Locked')
        .reduce((sum, p) => sum + (p.netSalary || 0), 0);

    return (
        <Container fluid className="p-4">
            <Row className="mb-4">
                <Col>
                    <motion.div
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.5 }}
                    >
                        <h2 className="fw-bold text-gradient">My Payslips</h2>
                        <p className="text-muted">Access your financial records with ease</p>
                    </motion.div>
                </Col>
            </Row>

            {/* Summary & Filters */}
            <Row className="mb-4">
                <Col md={8}>
                    <Card className="glass-effect border-0 h-100 uiverse-card">
                        <Card.Body className="d-flex align-items-center p-4">
                            <div className="bg-primary bg-opacity-10 p-3 rounded-circle me-4">
                                <FaChartLine className="text-primary fs-3" />
                            </div>
                            <div>
                                <h6 className="text-muted mb-1">Year-to-Date Earnings ({filterYear})</h6>
                                <h2 className="text-primary fw-bold mb-0">{formatCurrency(ytdEarnings)}</h2>
                            </div>
                        </Card.Body>
                    </Card>
                </Col>
                <Col md={4}>
                    <Card className="glass-effect border-0 h-100 uiverse-card">
                        <Card.Body className="p-4">
                            <Form.Group>
                                <Form.Label className="fw-semibold"><FaFilter className="me-2 text-primary" />Filter by Year</Form.Label>
                                <Form.Select
                                    value={filterYear}
                                    onChange={(e) => setFilterYear(parseInt(e.target.value))}
                                    className="border-0 shadow-sm"
                                    style={{ background: 'rgba(255,255,255,0.05)' }}
                                >
                                    {[2024, 2025, 2026].map(year => (
                                        <option key={year} value={year}>{year}</option>
                                    ))}
                                </Form.Select>
                            </Form.Group>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>

            {/* State Management */}
            {loading ? (
                <div className="d-flex flex-column align-items-center justify-content-center p-5 mt-5">
                    <div className="professional-loader mb-4"></div>
                    <p className="text-muted pulse">Securing your records...</p>
                </div>
            ) : payslips.length === 0 ? (
                <div className="text-center p-5 bg-light bg-opacity-10 rounded-4 mt-4 glass-effect">
                    <div className="mb-3">
                        <div className="bg-secondary bg-opacity-10 p-4 rounded-circle d-inline-block">
                            <FaFileInvoiceDollar className="text-secondary fs-1" />
                        </div>
                    </div>
                    <h4 className="fw-bold">No Records Found</h4>
                    <p className="text-muted mx-auto" style={{ maxWidth: '400px' }}>
                        We couldn't find any payslips for {filterYear}. If you believe this is an error, please contact HR.
                    </p>
                    <Button variant="outline-primary" onClick={() => fetchPayslips()} className="mt-2">
                        Refresh Records
                    </Button>
                </div>
            ) : (
                <Row className="g-4 mt-2">
                    {payslips.map((payslip, index) => (
                        <Col key={payslip._id} md={6} lg={4}>
                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.3, delay: index * 0.1 }}
                            >
                                <div className="payslip-card">
                                    <div className="d-flex justify-content-between align-items-start mb-4">
                                        <div>
                                            <h5 className="fw-bold mb-0">{getMonthName(payslip.month)}</h5>
                                            <span className="text-muted small">{payslip.year}</span>
                                        </div>
                                        <Badge bg={getStatusColor(payslip.status)} className="px-3">
                                            {payslip.status}
                                        </Badge>
                                    </div>

                                    <div className="mb-4">
                                        <div className="d-flex justify-content-between mb-2">
                                            <span className="text-muted">Net Pay</span>
                                            <span className="fw-bold text-primary fs-5">{formatCurrency(payslip.netSalary)}</span>
                                        </div>
                                        <div className="progress mb-2" style={{ height: '6px' }}>
                                            <div
                                                className="progress-bar bg-primary"
                                                role="progressbar"
                                                style={{ width: `${(payslip.netSalary / payslip.grossSalary) * 100}%` }}
                                            ></div>
                                        </div>
                                        <div className="d-flex justify-content-between small text-muted">
                                            <span>Gross: {formatCurrency(payslip.grossSalary)}</span>
                                            <span>Deductions: {formatCurrency(payslip.totalDeductions)}</span>
                                        </div>
                                    </div>

                                    <div className="d-grid shadow-sm">
                                        {(payslip.status === 'Approved' || payslip.status === 'Locked') ? (
                                            <Button
                                                variant="primary"
                                                onClick={() => handleDownload(payslip._id)}
                                                className="d-flex align-items-center justify-content-center gap-2 py-2"
                                            >
                                                <FaDownload /> Download PDF
                                            </Button>
                                        ) : (
                                            <Button disabled variant="outline-secondary" className="py-2">
                                                Locked / Pending
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            </motion.div>
                        </Col>
                    ))}
                </Row>
            )}
        </Container>
    );
};

export default MyPayslips;

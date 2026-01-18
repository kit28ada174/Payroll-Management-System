import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Table, Button, Modal, Form, Alert } from 'react-bootstrap';
import { FaPlus, FaHistory, FaEdit } from 'react-icons/fa';
import api from '../utils/api';
import SkeletonLoader from '../components/SkeletonLoader';
import { showToast } from '../components/Toast';
import { formatCurrency, formatDate } from '../utils/helpers';

const SalaryManagement = () => {
    const [employees, setEmployees] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [showHistoryModal, setShowHistoryModal] = useState(false);
    const [selectedEmployee, setSelectedEmployee] = useState(null);
    const [salaryHistory, setSalaryHistory] = useState([]);

    const [formData, setFormData] = useState({
        employee: '',
        basicSalary: '',
        hra: '',
        allowances: '',
        bonus: '',
        providentFund: '',
        professionalTax: '',
        otherDeductions: ''
    });

    const [calculatedSalary, setCalculatedSalary] = useState({
        gross: 0,
        deductions: 0,
        net: 0,
        incomeTax: 0
    });

    useEffect(() => {
        fetchEmployees();
    }, []);

    useEffect(() => {
        calculateSalary();
    }, [formData]);

    const fetchEmployees = async () => {
        try {
            setLoading(true);
            const response = await api.get('/employees', { params: { limit: 100 } });
            setEmployees(response.data.employees);
        } catch (error) {
            showToast('Error fetching employees', 'danger');
        } finally {
            setLoading(false);
        }
    };

    const calculateSalary = () => {
        const basic = parseFloat(formData.basicSalary) || 0;
        const hra = parseFloat(formData.hra) || 0;
        const allowances = parseFloat(formData.allowances) || 0;
        const bonus = parseFloat(formData.bonus) || 0;
        const pf = parseFloat(formData.providentFund) || 0;
        const pt = parseFloat(formData.professionalTax) || 0;
        const other = parseFloat(formData.otherDeductions) || 0;

        const gross = basic + hra + allowances + bonus;
        const annualGross = gross * 12;

        // Calculate income tax
        let incomeTax = 0;
        if (annualGross > 250000) {
            if (annualGross <= 500000) {
                incomeTax = ((annualGross - 250000) * 0.05) / 12;
            } else if (annualGross <= 1000000) {
                incomeTax = (12500 + (annualGross - 500000) * 0.20) / 12;
            } else {
                incomeTax = (112500 + (annualGross - 1000000) * 0.30) / 12;
            }
        }

        const totalDeductions = pf + pt + Math.round(incomeTax) + other;
        const net = gross - totalDeductions;

        setCalculatedSalary({
            gross,
            deductions: totalDeductions,
            net,
            incomeTax: Math.round(incomeTax)
        });
    };

    const handleShowModal = async (employee) => {
        setSelectedEmployee(employee);

        // Fetch existing salary structure
        try {
            const response = await api.get(`/salary/${employee._id}`);
            const salary = response.data;
            setFormData({
                employee: employee._id,
                basicSalary: salary.basicSalary,
                hra: salary.hra,
                allowances: salary.allowances,
                bonus: salary.bonus,
                providentFund: salary.providentFund,
                professionalTax: salary.professionalTax,
                otherDeductions: salary.otherDeductions
            });
        } catch (error) {
            // No existing salary, start fresh
            setFormData({
                employee: employee._id,
                basicSalary: '',
                hra: '',
                allowances: '',
                bonus: '',
                providentFund: '',
                professionalTax: '200',
                otherDeductions: ''
            });
        }

        setShowModal(true);
    };

    const handleCloseModal = () => {
        setShowModal(false);
        setSelectedEmployee(null);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await api.post('/salary', formData);
            showToast('Salary structure saved successfully', 'success');
            handleCloseModal();
            fetchEmployees();
        } catch (error) {
            showToast(error.response?.data?.message || 'Operation failed', 'danger');
        }
    };

    const handleViewHistory = async (employee) => {
        try {
            const response = await api.get(`/salary/${employee._id}/history`);
            setSalaryHistory(response.data);
            setSelectedEmployee(employee);
            setShowHistoryModal(true);
        } catch (error) {
            showToast('Error fetching salary history', 'danger');
        }
    };

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    return (
        <Container fluid className="p-4">
            <Row className="mb-4">
                <Col>
                    <h2 className="fw-bold">Salary Management</h2>
                    <p className="text-muted">Configure salary structures for employees</p>
                </Col>
            </Row>

            <Card>
                <Card.Body>
                    {loading ? (
                        <SkeletonLoader type="table" rows={10} />
                    ) : (
                        <Table responsive hover>
                            <thead>
                                <tr>
                                    <th>Employee ID</th>
                                    <th>Name</th>
                                    <th>Department</th>
                                    <th>Designation</th>
                                    <th>Current Salary</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {employees.map((emp) => (
                                    <tr key={emp._id}>
                                        <td><strong>{emp.employeeId}</strong></td>
                                        <td>{emp.firstName} {emp.lastName}</td>
                                        <td>{emp.department}</td>
                                        <td>{emp.designation}</td>
                                        <td>
                                            <span className="text-muted">Not configured</span>
                                        </td>
                                        <td>
                                            <Button
                                                size="sm"
                                                variant="outline-primary"
                                                className="me-2"
                                                onClick={() => handleShowModal(emp)}
                                            >
                                                <FaEdit className="me-1" /> Configure
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant="outline-secondary"
                                                onClick={() => handleViewHistory(emp)}
                                            >
                                                <FaHistory className="me-1" /> History
                                            </Button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </Table>
                    )}
                </Card.Body>
            </Card>

            {/* Salary Configuration Modal */}
            <Modal show={showModal} onHide={handleCloseModal} size="lg">
                <Modal.Header closeButton>
                    <Modal.Title>
                        Configure Salary - {selectedEmployee?.firstName} {selectedEmployee?.lastName}
                    </Modal.Title>
                </Modal.Header>
                <Form onSubmit={handleSubmit}>
                    <Modal.Body>
                        <Row>
                            <Col md={6}>
                                <h6 className="text-primary mb-3">Earnings</h6>
                                <Form.Group className="mb-3">
                                    <Form.Label>Basic Salary *</Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="basicSalary"
                                        value={formData.basicSalary}
                                        onChange={handleChange}
                                        required
                                    />
                                </Form.Group>
                                <Form.Group className="mb-3">
                                    <Form.Label>HRA</Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="hra"
                                        value={formData.hra}
                                        onChange={handleChange}
                                    />
                                </Form.Group>
                                <Form.Group className="mb-3">
                                    <Form.Label>Allowances</Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="allowances"
                                        value={formData.allowances}
                                        onChange={handleChange}
                                    />
                                </Form.Group>
                                <Form.Group className="mb-3">
                                    <Form.Label>Bonus</Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="bonus"
                                        value={formData.bonus}
                                        onChange={handleChange}
                                    />
                                </Form.Group>
                            </Col>

                            <Col md={6}>
                                <h6 className="text-danger mb-3">Deductions</h6>
                                <Form.Group className="mb-3">
                                    <Form.Label>Provident Fund</Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="providentFund"
                                        value={formData.providentFund}
                                        onChange={handleChange}
                                    />
                                </Form.Group>
                                <Form.Group className="mb-3">
                                    <Form.Label>Professional Tax</Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="professionalTax"
                                        value={formData.professionalTax}
                                        onChange={handleChange}
                                    />
                                </Form.Group>
                                <Form.Group className="mb-3">
                                    <Form.Label>Income Tax (Auto-calculated)</Form.Label>
                                    <Form.Control
                                        type="number"
                                        value={calculatedSalary.incomeTax}
                                        disabled
                                    />
                                    <Form.Text className="text-muted">
                                        Based on annual income tax slabs
                                    </Form.Text>
                                </Form.Group>
                                <Form.Group className="mb-3">
                                    <Form.Label>Other Deductions</Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="otherDeductions"
                                        value={formData.otherDeductions}
                                        onChange={handleChange}
                                    />
                                </Form.Group>
                            </Col>
                        </Row>

                        <Alert variant="info" className="mt-3">
                            <Row>
                                <Col md={4}>
                                    <strong>Gross Salary:</strong><br />
                                    <h5 className="text-success">{formatCurrency(calculatedSalary.gross)}</h5>
                                </Col>
                                <Col md={4}>
                                    <strong>Total Deductions:</strong><br />
                                    <h5 className="text-danger">{formatCurrency(calculatedSalary.deductions)}</h5>
                                </Col>
                                <Col md={4}>
                                    <strong>Net Salary:</strong><br />
                                    <h5 className="text-primary">{formatCurrency(calculatedSalary.net)}</h5>
                                </Col>
                            </Row>
                        </Alert>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={handleCloseModal}>
                            Cancel
                        </Button>
                        <Button variant="primary" type="submit">
                            Save Salary Structure
                        </Button>
                    </Modal.Footer>
                </Form>
            </Modal>

            {/* Salary History Modal */}
            <Modal show={showHistoryModal} onHide={() => setShowHistoryModal(false)} size="lg">
                <Modal.Header closeButton>
                    <Modal.Title>
                        Salary History - {selectedEmployee?.firstName} {selectedEmployee?.lastName}
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {salaryHistory.length === 0 ? (
                        <p className="text-center text-muted">No salary history found</p>
                    ) : (
                        <Table responsive>
                            <thead>
                                <tr>
                                    <th>Effective From</th>
                                    <th>Basic</th>
                                    <th>Gross</th>
                                    <th>Deductions</th>
                                    <th>Net</th>
                                    <th>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {salaryHistory.map((salary, index) => (
                                    <tr key={index}>
                                        <td>{formatDate(salary.effectiveFrom)}</td>
                                        <td>{formatCurrency(salary.basicSalary)}</td>
                                        <td>{formatCurrency(salary.grossSalary)}</td>
                                        <td>{formatCurrency(salary.totalDeductions)}</td>
                                        <td><strong>{formatCurrency(salary.netSalary)}</strong></td>
                                        <td>
                                            <span className={`badge bg-${salary.isActive ? 'success' : 'secondary'}`}>
                                                {salary.isActive ? 'Active' : 'Inactive'}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </Table>
                    )}
                </Modal.Body>
            </Modal>
        </Container>
    );
};

export default SalaryManagement;

import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Form, Button, Alert } from 'react-bootstrap';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FaEnvelope, FaLock, FaUser, FaPhone, FaBuilding } from 'react-icons/fa';
import api from '../utils/api';
import { showToast } from '../components/Toast';
import { useAuth } from '../context/AuthContext';

const Register = () => {
    const [formData, setFormData] = useState({
        // User credentials
        email: '',
        password: '',
        confirmPassword: '',
        securityQuestion: "What is your mother's maiden name?",
        securityAnswer: '',
        // Basic Employee details
        firstName: '',
        lastName: '',
        phone: '',
        dateOfBirth: '',
        gender: 'Male',
        department: 'Engineering',
        designation: '',
        // Education/College
        college: 'Other',
        branch: '',
        division: '',
        prn: '',
        branchDivision: '',
        // Address
        street: '',
        city: '',
        state: '',
        zipCode: '',
        // Detailed Employment
        employmentType: 'Full-Time',
        workLocation: 'Office',
        joiningDate: '',
        emergencyContact: '',
        // Salary & Compensation
        basicSalary: '',
        hra: '',
        travelAllowance: '',
        medicalAllowance: '',
        bonusIncentive: '',
        payFrequency: 'Monthly',
        overtimeEligible: 'No',
        // Tax & Compliance
        panNumber: '',
        aadhaarNumber: '',
        pfAccountNumber: '',
        esiNumber: '',
        taxRegime: 'New',
        // Bank Details
        accountNumber: '',
        bankName: '',
        ifscCode: '',
        accountHolderName: '',
        paymentMethod: 'Bank Transfer',
        // Attendance
        weeklyOff: 'Saturday, Sunday'
    });

    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const { register, user } = useAuth();

    // Redirect if already logged in (or after successful registration)
    useEffect(() => {
        if (user) {
            navigate('/dashboard');
        }
    }, [user, navigate]);

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (formData.password !== formData.confirmPassword) {
            setError('Passwords do not match');
            return;
        }

        if (formData.password.length < 6) {
            setError('Password must be at least 6 characters');
            return;
        }

        setLoading(true);

        try {
            const payload = {
                // ... (abbrev) ...
                email: formData.email,
                password: formData.password,
                securityQuestion: formData.securityQuestion,
                securityAnswer: formData.securityAnswer,
                firstName: formData.firstName,
                lastName: formData.lastName,
                phone: formData.phone,
                dateOfBirth: formData.dateOfBirth,
                gender: formData.gender,
                department: formData.department,
                designation: formData.designation,
                address: {
                    street: formData.street,
                    city: formData.city,
                    state: formData.state,
                    zipCode: formData.zipCode
                },
                bankDetails: {
                    accountNumber: formData.accountNumber,
                    bankName: formData.bankName,
                    ifscCode: formData.ifscCode,
                    accountHolderName: formData.accountHolderName,
                    paymentMethod: formData.paymentMethod
                },
                college: formData.college,
                branch: formData.college === 'Other' ? formData.branch : undefined,
                division: formData.college === 'Other' ? formData.division : undefined,
                prn: formData.college === 'VIT' ? formData.prn : undefined,
                branchDivision: formData.college === 'VIT' ? formData.branchDivision : undefined,
                // Phase 4 - Comprehensive Fields
                emergencyContact: { phone: formData.emergencyContact },
                employmentType: formData.employmentType,
                workLocation: formData.workLocation,
                joiningDate: formData.joiningDate,
                basicSalary: Number(formData.basicSalary) || 0,
                hra: Number(formData.hra) || 0,
                travelAllowance: Number(formData.travelAllowance) || 0,
                medicalAllowance: Number(formData.medicalAllowance) || 0,
                bonusIncentive: Number(formData.bonusIncentive) || 0,
                payFrequency: formData.payFrequency,
                overtimeEligible: formData.overtimeEligible === 'Yes',
                panNumber: formData.panNumber,
                aadhaarNumber: formData.aadhaarNumber,
                pfAccountNumber: formData.pfAccountNumber,
                esiNumber: formData.esiNumber,
                taxRegime: formData.taxRegime,
                weeklyOff: formData.weeklyOff
            };

            const result = await register(payload);

            if (result.success) {
                showToast('Registration successful! Welcome aboard.', 'success');
                // navigate('/dashboard'); // Handled by useEffect
            } else {
                setError(result.message);
            }
        } catch (err) {
            setError('An unexpected error occurred');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-vh-100 d-flex align-items-center py-5" style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
            <Container>
                <Row className="justify-content-center">
                    <Col md={12} lg={10}>
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5 }}
                        >
                            <Card className="shadow-lg border-0 glass-effect">
                                <Card.Body className="p-4 p-md-5">
                                    <div className="text-center mb-5">
                                        <h2 className="fw-bold text-gradient">🚀 Employee Registration</h2>
                                        <p className="text-muted">Complete the form below to join the organization</p>
                                    </div>

                                    {error && <Alert variant="danger" className="text-center mb-4">{error}</Alert>}

                                    <Form onSubmit={handleSubmit}>
                                        {/* SECTION 1: Account & Security */}
                                        <div className="uiverse-card mb-4 p-4 rounded-4 shadow-sm border border-opacity-10">
                                            <h5 className="mb-4 text-primary d-flex align-items-center">
                                                <FaLock className="me-2" /> Account Credentials
                                            </h5>
                                            <Row>
                                                <Col md={4}>
                                                    <Form.Group className="mb-3">
                                                        <Form.Label>Email Address *</Form.Label>
                                                        <div className="position-relative">
                                                            <FaEnvelope className="position-absolute top-50 translate-middle-y ms-3 text-muted" />
                                                            <Form.Control type="email" name="email" placeholder="email@corp.com" value={formData.email} onChange={handleChange} required className="ps-5" />
                                                        </div>
                                                    </Form.Group>
                                                </Col>
                                                <Col md={4}>
                                                    <Form.Group className="mb-3">
                                                        <Form.Label>Password *</Form.Label>
                                                        <div className="position-relative">
                                                            <FaLock className="position-absolute top-50 translate-middle-y ms-3 text-muted" />
                                                            <Form.Control type="password" name="password" placeholder="Min 6 chars" value={formData.password} onChange={handleChange} required className="ps-5" />
                                                        </div>
                                                    </Form.Group>
                                                </Col>
                                                <Col md={4}>
                                                    <Form.Group className="mb-3">
                                                        <Form.Label>Confirm Password *</Form.Label>
                                                        <div className="position-relative">
                                                            <FaLock className="position-absolute top-50 translate-middle-y ms-3 text-muted" />
                                                            <Form.Control type="password" name="confirmPassword" placeholder="Repeat password" value={formData.confirmPassword} onChange={handleChange} required className="ps-5" />
                                                        </div>
                                                    </Form.Group>
                                                </Col>
                                            </Row>
                                            <Row>
                                                <Col md={6}>
                                                    <Form.Group className="mb-3">
                                                        <Form.Label>Security Question *</Form.Label>
                                                        <Form.Select name="securityQuestion" value={formData.securityQuestion} onChange={handleChange}>
                                                            <option>What is your mother's maiden name?</option>
                                                            <option>What was your first pet's name?</option>
                                                            <option>What city were you born in?</option>
                                                            <option>What is your favorite food?</option>
                                                        </Form.Select>
                                                    </Form.Group>
                                                </Col>
                                                <Col md={6}>
                                                    <Form.Group className="mb-3">
                                                        <Form.Label>Security Answer *</Form.Label>
                                                        <Form.Control type="text" name="securityAnswer" placeholder="Answer" value={formData.securityAnswer} onChange={handleChange} required />
                                                    </Form.Group>
                                                </Col>
                                            </Row>
                                        </div>

                                        {/* SECTION 2: Personal Details */}
                                        <div className="uiverse-card mb-4 p-4 rounded-4 shadow-sm border border-opacity-10">
                                            <h5 className="mb-4 text-primary d-flex align-items-center">
                                                <FaUser className="me-2" /> Personal Information
                                            </h5>
                                            <Row>
                                                <Col md={4}>
                                                    <Form.Group className="mb-3">
                                                        <Form.Label>First Name *</Form.Label>
                                                        <Form.Control type="text" name="firstName" placeholder="First Name" value={formData.firstName} onChange={handleChange} required />
                                                    </Form.Group>
                                                </Col>
                                                <Col md={4}>
                                                    <Form.Group className="mb-3">
                                                        <Form.Label>Last Name *</Form.Label>
                                                        <Form.Control type="text" name="lastName" placeholder="Last Name" value={formData.lastName} onChange={handleChange} required />
                                                    </Form.Group>
                                                </Col>
                                                <Col md={4}>
                                                    <Form.Group className="mb-3">
                                                        <Form.Label>Phone Number *</Form.Label>
                                                        <div className="position-relative">
                                                            <FaPhone className="position-absolute top-50 translate-middle-y ms-3 text-muted" />
                                                            <Form.Control type="tel" name="phone" placeholder="Phone" value={formData.phone} onChange={handleChange} required className="ps-5" />
                                                        </div>
                                                    </Form.Group>
                                                </Col>
                                            </Row>
                                            <Row>
                                                <Col md={4}>
                                                    <Form.Group className="mb-3">
                                                        <Form.Label>Date of Birth *</Form.Label>
                                                        <Form.Control type="date" name="dateOfBirth" value={formData.dateOfBirth} onChange={handleChange} required />
                                                    </Form.Group>
                                                </Col>
                                                <Col md={4}>
                                                    <Form.Group className="mb-3">
                                                        <Form.Label>Gender *</Form.Label>
                                                        <Form.Select name="gender" value={formData.gender} onChange={handleChange} required>
                                                            <option value="Male">Male</option>
                                                            <option value="Female">Female</option>
                                                            <option value="Other">Other</option>
                                                        </Form.Select>
                                                    </Form.Group>
                                                </Col>
                                                <Col md={4}>
                                                    <Form.Group className="mb-3">
                                                        <Form.Label>Emergency Contact</Form.Label>
                                                        <Form.Control type="tel" name="emergencyContact" placeholder="Emergency Phone" value={formData.emergencyContact} onChange={handleChange} />
                                                    </Form.Group>
                                                </Col>
                                            </Row>
                                        </div>

                                        {/* SECTION 3: Employment Info */}
                                        <div className="uiverse-card mb-4 p-4 rounded-4 shadow-sm border border-opacity-10">
                                            <h5 className="mb-4 text-primary d-flex align-items-center">
                                                <FaBuilding className="me-2" /> Employment & Work
                                            </h5>
                                            <Row>
                                                <Col md={6}>
                                                    <Form.Group className="mb-3">
                                                        <Form.Label>Department *</Form.Label>
                                                        <Form.Select name="department" value={formData.department} onChange={handleChange} required>
                                                            <option value="Engineering">Engineering</option>
                                                            <option value="HR">HR</option>
                                                            <option value="Finance">Finance</option>
                                                            <option value="Marketing">Marketing</option>
                                                            <option value="Sales">Sales</option>
                                                            <option value="Operations">Operations</option>
                                                            <option value="IT Support">IT Support</option>
                                                        </Form.Select>
                                                    </Form.Group>
                                                </Col>
                                                <Col md={6}>
                                                    <Form.Group className="mb-3">
                                                        <Form.Label>Designation *</Form.Label>
                                                        <Form.Control type="text" name="designation" placeholder="e.g. Software Engineer" value={formData.designation} onChange={handleChange} required />
                                                    </Form.Group>
                                                </Col>
                                            </Row>
                                            <Row>
                                                <Col md={4}>
                                                    <Form.Group className="mb-3">
                                                        <Form.Label>Employment Type</Form.Label>
                                                        <Form.Select name="employmentType" value={formData.employmentType} onChange={handleChange}>
                                                            <option value="Full-Time">Full-Time</option>
                                                            <option value="Part-Time">Part-Time</option>
                                                            <option value="Contract">Contract</option>
                                                            <option value="Intern">Intern</option>
                                                        </Form.Select>
                                                    </Form.Group>
                                                </Col>
                                                <Col md={4}>
                                                    <Form.Group className="mb-3">
                                                        <Form.Label>Work Location</Form.Label>
                                                        <Form.Select name="workLocation" value={formData.workLocation} onChange={handleChange}>
                                                            <option value="Office">Office</option>
                                                            <option value="Remote">Remote</option>
                                                            <option value="Hybrid">Hybrid</option>
                                                        </Form.Select>
                                                    </Form.Group>
                                                </Col>
                                                <Col md={4}>
                                                    <Form.Group className="mb-3">
                                                        <Form.Label>Joining Date</Form.Label>
                                                        <Form.Control type="date" name="joiningDate" value={formData.joiningDate} onChange={handleChange} />
                                                    </Form.Group>
                                                </Col>
                                            </Row>
                                        </div>

                                        {/* SECTION 4: Financial Info */}
                                        <div className="uiverse-card mb-4 p-4 rounded-4 shadow-sm border border-opacity-10">
                                            <h5 className="mb-4 text-primary">💰 Salary & Financials</h5>
                                            <Row>
                                                <Col md={4}>
                                                    <Form.Group className="mb-3">
                                                        <Form.Label>Basic Salary</Form.Label>
                                                        <Form.Control type="number" name="basicSalary" placeholder="0" value={formData.basicSalary} onChange={handleChange} />
                                                    </Form.Group>
                                                </Col>
                                                <Col md={4}>
                                                    <Form.Group className="mb-3">
                                                        <Form.Label>HRA</Form.Label>
                                                        <Form.Control type="number" name="hra" placeholder="0" value={formData.hra} onChange={handleChange} />
                                                    </Form.Group>
                                                </Col>
                                                <Col md={4}>
                                                    <Form.Group className="mb-3">
                                                        <Form.Label>Bonus / Incentive</Form.Label>
                                                        <Form.Control type="number" name="bonusIncentive" placeholder="0" value={formData.bonusIncentive} onChange={handleChange} />
                                                    </Form.Group>
                                                </Col>
                                            </Row>
                                            <Row>
                                                <Col md={4}>
                                                    <Form.Group className="mb-3">
                                                        <Form.Label>Pay Frequency</Form.Label>
                                                        <Form.Select name="payFrequency" value={formData.payFrequency} onChange={handleChange}>
                                                            <option value="Monthly">Monthly</option>
                                                            <option value="Weekly">Weekly</option>
                                                        </Form.Select>
                                                    </Form.Group>
                                                </Col>
                                                <Col md={4}>
                                                    <Form.Group className="mb-3">
                                                        <Form.Label>Overtime Eligible</Form.Label>
                                                        <Form.Select name="overtimeEligible" value={formData.overtimeEligible} onChange={handleChange}>
                                                            <option value="No">No</option>
                                                            <option value="Yes">Yes</option>
                                                        </Form.Select>
                                                    </Form.Group>
                                                </Col>
                                                <Col md={4}>
                                                    <Form.Group className="mb-3">
                                                        <Form.Label>Weekly Off</Form.Label>
                                                        <Form.Control type="text" name="weeklyOff" placeholder="e.g. Sunday" value={formData.weeklyOff} onChange={handleChange} />
                                                    </Form.Group>
                                                </Col>
                                            </Row>
                                        </div>

                                        {/* SECTION 5: Tax & Bank */}
                                        <div className="uiverse-card mb-4 p-4 rounded-4 shadow-sm border border-opacity-10">
                                            <h5 className="mb-4 text-primary">⚖️ Compliance & Bank</h5>
                                            <Row>
                                                <Col md={6}>
                                                    <Form.Group className="mb-3">
                                                        <Form.Label>PAN Number</Form.Label>
                                                        <Form.Control type="text" name="panNumber" placeholder="ABCDE1234F" value={formData.panNumber} onChange={handleChange} />
                                                    </Form.Group>
                                                </Col>
                                                <Col md={6}>
                                                    <Form.Group className="mb-3">
                                                        <Form.Label>Aadhaar Number</Form.Label>
                                                        <Form.Control type="text" name="aadhaarNumber" placeholder="12-digit #" value={formData.aadhaarNumber} onChange={handleChange} />
                                                    </Form.Group>
                                                </Col>
                                            </Row>
                                            <Row>
                                                <Col md={4}>
                                                    <Form.Group className="mb-3">
                                                        <Form.Label>Account Number</Form.Label>
                                                        <Form.Control type="text" name="accountNumber" placeholder="Bank Acc No." value={formData.accountNumber} onChange={handleChange} />
                                                    </Form.Group>
                                                </Col>
                                                <Col md={4}>
                                                    <Form.Group className="mb-3">
                                                        <Form.Label>IFSC Code</Form.Label>
                                                        <Form.Control type="text" name="ifscCode" placeholder="IFSC" value={formData.ifscCode} onChange={handleChange} />
                                                    </Form.Group>
                                                </Col>
                                                <Col md={4}>
                                                    <Form.Group className="mb-3">
                                                        <Form.Label>Payment Method</Form.Label>
                                                        <Form.Select name="paymentMethod" value={formData.paymentMethod} onChange={handleChange}>
                                                            <option value="Bank Transfer">Bank Transfer</option>
                                                            <option value="Cheque">Cheque</option>
                                                        </Form.Select>
                                                    </Form.Group>
                                                </Col>
                                            </Row>
                                        </div>

                                        {/* SECTION 6: Address & College */}
                                        <div className="uiverse-card mb-4 p-4 rounded-4 shadow-sm border border-opacity-10">
                                            <h5 className="mb-4 text-primary">📍 Location & Institute</h5>
                                            <Row>
                                                <Col md={4}>
                                                    <Form.Group className="mb-3">
                                                        <Form.Label>City</Form.Label>
                                                        <Form.Control type="text" name="city" placeholder="City" value={formData.city} onChange={handleChange} />
                                                    </Form.Group>
                                                </Col>
                                                <Col md={4}>
                                                    <Form.Group className="mb-3">
                                                        <Form.Label>State</Form.Label>
                                                        <Form.Control type="text" name="state" placeholder="State" value={formData.state} onChange={handleChange} />
                                                    </Form.Group>
                                                </Col>
                                                <Col md={4}>
                                                    <Form.Group className="mb-3">
                                                        <Form.Label>ZIP Code</Form.Label>
                                                        <Form.Control type="text" name="zipCode" placeholder="ZIP" value={formData.zipCode} onChange={handleChange} />
                                                    </Form.Group>
                                                </Col>
                                            </Row>
                                            <hr className="my-4 op-10" />
                                            <Form.Group className="mb-3">
                                                <Form.Label className="fw-bold">Institute *</Form.Label>
                                                <div className="d-flex gap-4">
                                                    <Form.Check type="radio" label="VIT" name="college" value="VIT" checked={formData.college === 'VIT'} onChange={handleChange} />
                                                    <Form.Check type="radio" label="Other" name="college" value="Other" checked={formData.college === 'Other'} onChange={handleChange} />
                                                </div>
                                            </Form.Group>

                                            {formData.college === 'VIT' ? (
                                                <Row>
                                                    <Col md={6}>
                                                        <Form.Group className="mb-3">
                                                            <Form.Label>PRN *</Form.Label>
                                                            <Form.Control type="text" name="prn" placeholder="PRN" value={formData.prn} onChange={handleChange} required />
                                                        </Form.Group>
                                                    </Col>
                                                    <Col md={6}>
                                                        <Form.Group className="mb-3">
                                                            <Form.Label>Branch-Division *</Form.Label>
                                                            <Form.Control type="text" name="branchDivision" placeholder="e.g. CS-A" value={formData.branchDivision} onChange={handleChange} required />
                                                        </Form.Group>
                                                    </Col>
                                                </Row>
                                            ) : (
                                                <Row>
                                                    <Col md={6}>
                                                        <Form.Group className="mb-3">
                                                            <Form.Label>Branch *</Form.Label>
                                                            <Form.Control type="text" name="branch" placeholder="Major" value={formData.branch} onChange={handleChange} required />
                                                        </Form.Group>
                                                    </Col>
                                                    <Col md={6}>
                                                        <Form.Group className="mb-3">
                                                            <Form.Label>Division *</Form.Label>
                                                            <Form.Control type="text" name="division" placeholder="Section" value={formData.division} onChange={handleChange} required />
                                                        </Form.Group>
                                                    </Col>
                                                </Row>
                                            )}
                                        </div>

                                        <Button
                                            type="submit"
                                            className="w-100 btn-primary mt-4 py-3 fw-bold rounded-pill shadow"
                                            disabled={loading}
                                            style={{ fontSize: '1.25rem' }}
                                        >
                                            {loading ? '🚀 Joining...' : '🚀 Complete Registration'}
                                        </Button>
                                    </Form>

                                    <div className="text-center mt-4">
                                        <p className="text-muted">
                                            Already have an account?{' '}
                                            <Link to="/login" className="text-primary fw-bold text-decoration-none">
                                                Sign In Here
                                            </Link>
                                        </p>
                                    </div>
                                </Card.Body>
                            </Card>
                        </motion.div>
                    </Col>
                </Row>
            </Container>
        </div>
    );
};

export default Register;

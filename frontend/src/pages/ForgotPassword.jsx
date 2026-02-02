import React, { useState } from 'react';
import { Container, Row, Col, Card, Form, Button, Alert } from 'react-bootstrap';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FaEnvelope, FaLock, FaQuestionCircle, FaArrowLeft } from 'react-icons/fa';
import api from '../utils/api';
import { showToast } from '../components/Toast';

const ForgotPassword = () => {
    const [step, setStep] = useState(1); // 1: Email, 2: Answer & Reset
    const [email, setEmail] = useState('');
    const [securityQuestion, setSecurityQuestion] = useState('');
    const [securityAnswer, setSecurityAnswer] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleEmailSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const response = await api.post('/auth/forgot-password', { email });
            setSecurityQuestion(response.data.securityQuestion);
            setStep(2);
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to find account');
        } finally {
            setLoading(false);
        }
    };

    const handleResetSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (newPassword !== confirmPassword) {
            setError('Passwords do not match');
            return;
        }

        if (newPassword.length < 6) {
            setError('Password must be at least 6 characters');
            return;
        }

        setLoading(true);

        try {
            const response = await api.post('/auth/reset-password-security', {
                email,
                securityAnswer,
                newPassword
            });
            showToast('Password reset successful! Please login.', 'success');
            navigate('/login');
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to reset password');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-vh-100 d-flex align-items-center justify-content-center" style={{ background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)' }}>
            <Container>
                <Row className="justify-content-center">
                    <Col md={6} lg={5}>
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5 }}
                        >
                            <Card className="shadow-lg border-0 rounded-4 overflow-hidden">
                                <Card.Body className="p-5">
                                    <div className="text-center mb-4">
                                        <div className="bg-primary bg-opacity-10 rounded-circle d-inline-flex p-3 mb-3">
                                            <FaLock className="text-primary fs-3" />
                                        </div>
                                        <h2 className="fw-bold">Password Recovery</h2>
                                        <p className="text-muted">
                                            {step === 1 ? 'Enter your email to find your account' : 'Answer your security question'}
                                        </p>
                                    </div>

                                    {error && <Alert variant="danger" className="border-0 shadow-sm">{error}</Alert>}

                                    {step === 1 ? (
                                        <Form onSubmit={handleEmailSubmit}>
                                            <Form.Group className="mb-4">
                                                <Form.Label className="fw-semibold">Email Address</Form.Label>
                                                <div className="position-relative">
                                                    <FaEnvelope className="position-absolute top-50 translate-middle-y ms-3 text-primary" style={{ zIndex: 10 }} />
                                                    <Form.Control
                                                        type="email"
                                                        placeholder="name@company.com"
                                                        value={email}
                                                        onChange={(e) => setEmail(e.target.value)}
                                                        required
                                                        className="ps-5 py-3 rounded-3"
                                                    />
                                                </div>
                                            </Form.Group>

                                            <Button type="submit" className="w-100 btn-primary py-3 fw-bold rounded-3 shadow-sm" disabled={loading}>
                                                {loading ? 'Searching...' : 'Continue'}
                                            </Button>
                                        </Form>
                                    ) : (
                                        <Form onSubmit={handleResetSubmit}>
                                            <div className="mb-4 p-3 rounded border border-opacity-10">
                                                <small className="text-uppercase text-muted fw-bold" style={{ fontSize: '0.75rem' }}>Security Question</small>
                                                <p className="mb-0 fw-semibold fs-5">{securityQuestion}</p>
                                            </div>

                                            <Form.Group className="mb-3">
                                                <Form.Label className="fw-semibold text-primary">Your Answer</Form.Label>
                                                <div className="position-relative">
                                                    <FaQuestionCircle className="position-absolute top-50 translate-middle-y ms-3 text-primary" style={{ zIndex: 10 }} />
                                                    <Form.Control
                                                        type="text"
                                                        placeholder="Type your security answer here..."
                                                        value={securityAnswer}
                                                        onChange={(e) => setSecurityAnswer(e.target.value)}
                                                        required
                                                        autoFocus
                                                        className="ps-5 py-3 rounded-3 border border-primary"
                                                    />
                                                </div>
                                            </Form.Group>

                                            <Form.Group className="mb-3">
                                                <Form.Label className="fw-semibold">New Password</Form.Label>
                                                <div className="position-relative">
                                                    <FaLock className="position-absolute top-50 translate-middle-y ms-3 text-primary" style={{ zIndex: 10 }} />
                                                    <Form.Control
                                                        type="password"
                                                        placeholder="Min 6 characters"
                                                        value={newPassword}
                                                        onChange={(e) => setNewPassword(e.target.value)}
                                                        required
                                                        className="ps-5 py-3 rounded-3"
                                                    />
                                                </div>
                                            </Form.Group>

                                            <Form.Group className="mb-4">
                                                <Form.Label className="fw-semibold">Confirm Password</Form.Label>
                                                <div className="position-relative">
                                                    <FaLock className="position-absolute top-50 translate-middle-y ms-3 text-primary" style={{ zIndex: 10 }} />
                                                    <Form.Control
                                                        type="password"
                                                        placeholder="Repeat password"
                                                        value={confirmPassword}
                                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                                        required
                                                        className="ps-5 py-3 rounded-3"
                                                    />
                                                </div>
                                            </Form.Group>

                                            <Button type="submit" className="w-100 btn-primary py-3 fw-bold rounded-3 shadow-sm" disabled={loading}>
                                                {loading ? 'Resetting...' : 'Reset Password'}
                                            </Button>
                                        </Form>
                                    )}

                                    <div className="text-center mt-4">
                                        <Link to="/login" className="text-decoration-none text-muted fw-semibold d-inline-flex align-items-center hover-primary">
                                            <FaArrowLeft className="me-2" /> Back to Login
                                        </Link>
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

export default ForgotPassword;

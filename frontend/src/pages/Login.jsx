import React, { useState } from 'react';
import { Container, Row, Col, Card, Form, Button, Alert } from 'react-bootstrap';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FaEnvelope, FaLock } from 'react-icons/fa';
import { useAuth } from '../context/AuthContext';

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const { login } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        const result = await login(email, password);

        if (result.success) {
            navigate('/dashboard');
        } else {
            setError(result.message);
        }

        setLoading(false);
    };

    return (
        <div className="min-vh-100 d-flex align-items-center" style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
            <Container>
                <Row className="justify-content-center">
                    <Col md={6} lg={5}>
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5 }}
                        >
                            <Card className="shadow-lg border-0 glass-effect uiverse-card">
                                <Card.Body className="p-5">
                                    <div className="text-center mb-4">
                                        <h2 className="fw-bold text-gradient">💼 Payroll System</h2>
                                        <p className="text-muted">Sign in to your account</p>
                                    </div>

                                    {error && <Alert variant="danger">{error}</Alert>}

                                    <Form onSubmit={handleSubmit}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Email Address</Form.Label>
                                            <div className="position-relative">
                                                <FaEnvelope className="position-absolute top-50 translate-middle-y ms-3 text-muted" />
                                                <Form.Control
                                                    type="email"
                                                    placeholder="Enter your email"
                                                    value={email}
                                                    onChange={(e) => setEmail(e.target.value)}
                                                    required
                                                    className="ps-5"
                                                />
                                            </div>
                                        </Form.Group>

                                        <Form.Group className="mb-4">
                                            <Form.Label>Password</Form.Label>
                                            <div className="position-relative">
                                                <FaLock className="position-absolute top-50 translate-middle-y ms-3 text-muted" />
                                                <Form.Control
                                                    type="password"
                                                    placeholder="Enter your password"
                                                    value={password}
                                                    onChange={(e) => setPassword(e.target.value)}
                                                    required
                                                    className="ps-5"
                                                />
                                            </div>
                                        </Form.Group>

                                        <Button
                                            type="submit"
                                            className="w-100 btn-primary"
                                            disabled={loading}
                                        >
                                            {loading ? 'Signing in...' : 'Sign In'}
                                        </Button>
                                    </Form>

                                    <div className="text-center mt-3">
                                        <p className="mb-0">
                                            Don't have an account?{' '}
                                            <Link to="/register" className="text-primary fw-semibold">
                                                Register here
                                            </Link>
                                        </p>
                                    </div>

                                    <div className="mt-4 p-3 bg-light rounded">
                                        <p className="mb-2 small fw-semibold">Demo Credentials:</p>
                                        <p className="mb-1 small"><strong>Super Admin:</strong> super@payroll.com / Super@123</p>
                                        <p className="mb-1 small"><strong>Admin:</strong> admin@payroll.com / Admin@123</p>
                                        <p className="mb-1 small"><strong>HR:</strong> hr@payroll.com / HR@123</p>
                                        <p className="mb-0 small"><strong>Employee:</strong> john.doe@payroll.com / Employee@123</p>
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

export default Login;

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
        <div className="min-vh-100 d-flex overflow-hidden">
            {/* Left Side - Branding (Hidden on mobile) */}
            <Col md={5} lg={6} className="d-none d-md-flex flex-column justify-content-center align-items-center text-white p-5 relative"
                style={{
                    background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)',
                    position: 'relative',
                    overflow: 'hidden'
                }}>
                {/* Abstract Background Shapes */}
                <div style={{
                    position: 'absolute', top: '-10%', left: '-10%', width: '400px', height: '400px',
                    background: 'rgba(99, 102, 241, 0.15)', borderRadius: '50%', filter: 'blur(80px)'
                }} />
                <div style={{
                    position: 'absolute', bottom: '-10%', right: '-10%', width: '300px', height: '300px',
                    background: 'rgba(139, 92, 246, 0.15)', borderRadius: '50%', filter: 'blur(60px)'
                }} />

                <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.8 }}
                    className="position-relative text-center z-1"
                >
                    <div className="mb-4">
                        <img src="https://ui-avatars.com/api/?name=P+S&background=6366f1&color=fff&size=128&rounded=true&bold=true" alt="Logo" className="shadow-lg rounded-circle" style={{ width: '80px', height: '80px' }} />
                    </div>
                    <h1 className="display-4 fw-bold mb-3">Payroll System</h1>
                    <p className="lead opacity-75 mb-4">Streamline your workforce management with our <br /> advanced payroll solution.</p>
                </motion.div>
            </Col>

            {/* Right Side - Login Form */}
            <Col md={7} lg={6} className="d-flex align-items-center justify-content-center p-4 p-md-5 bg-card">
                <Container fluid className="p-0" style={{ maxWidth: '450px' }}>
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5, delay: 0.2 }}
                    >
                        <div className="mb-5">
                            <h2 className="fw-bold mb-2 text-primary">Welcome Back! 👋</h2>
                            <p className="text-muted">Please enter your details to sign in.</p>
                        </div>

                        {error && (
                            <Alert variant="danger" className="border-0 shadow-sm mb-4">
                                <i className="fas fa-exclamation-circle me-2"></i>{error}
                            </Alert>
                        )}

                        <Form onSubmit={handleSubmit}>
                            <Form.Group className="mb-4">
                                <Form.Label className="fw-semibold">Email Address</Form.Label>
                                <div className="position-relative">
                                    <FaEnvelope className="position-absolute top-50 translate-middle-y ms-3 text-primary" style={{ zIndex: 10, fontSize: '1.1rem' }} />
                                    <Form.Control
                                        type="email"
                                        placeholder="name@company.com"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        required
                                        className="ps-5 py-3 rounded-3 border-light shadow-sm"
                                        style={{ transition: 'all 0.3s' }}
                                    />
                                </div>
                            </Form.Group>

                            <Form.Group className="mb-4">
                                <div className="d-flex justify-content-between align-items-center mb-1">
                                    <Form.Label className="fw-semibold mb-0">Password</Form.Label>
                                    <Link to="/forgot-password" style={{ fontSize: '0.85rem' }} className="text-primary text-decoration-none fw-medium">Forgot Password?</Link>
                                </div>
                                <div className="position-relative">
                                    <FaLock className="position-absolute top-50 translate-middle-y ms-3 text-primary" style={{ zIndex: 10, fontSize: '1.1rem' }} />
                                    <Form.Control
                                        type="password"
                                        placeholder="••••••••"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        required
                                        className="ps-5 py-3 rounded-3 border-light shadow-sm"
                                    />
                                </div>
                            </Form.Group>

                            <Button
                                type="submit"
                                className="w-100 btn-primary py-3 fw-bold rounded-3 shadow-sm mb-4"
                                disabled={loading}
                                style={{ letterSpacing: '0.5px' }}
                            >
                                {loading ? 'Authenticating...' : 'Sign In'}
                            </Button>
                        </Form>

                        <div className="text-center">
                            <p className="text-muted">
                                Don't have an account?{' '}
                                <Link to="/register" className="text-primary fw-bold text-decoration-none">
                                    Create Account
                                </Link>
                            </p>
                        </div>

                        {/* Demo Credentials Box */}
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: 1 }}
                            className="mt-5 p-3 rounded-3 bg-light border border-opacity-10 text-dark demo-credentials-box"
                            style={{ fontSize: '0.85rem' }}
                        >
                            <p className="mb-2 fw-bold text-uppercase tracking-wider text-muted small">Demo Access</p>
                            <div className="d-flex justify-content-between mb-1">
                                <span>Super Admin:</span>
                                <span className="font-monospace fw-bold">super@payroll.com / Super@123</span>
                            </div>
                            <div className="d-flex justify-content-between mb-1">
                                <span>Admin:</span>
                                <span className="font-monospace fw-bold">admin@payroll.com / Admin@123</span>
                            </div>
                            <div className="d-flex justify-content-between mb-1">
                                <span>HR:</span>
                                <span className="font-monospace fw-bold">hr@payroll.com / HR@123</span>
                            </div>
                            <div className="d-flex justify-content-between mb-1">
                                <span>Employee:</span>
                                <span className="font-monospace fw-bold">john.doe@payroll.com / Employee@123</span>
                            </div>
                        </motion.div>
                    </motion.div>
                </Container>
            </Col>
        </div>
    );
};

export default Login;

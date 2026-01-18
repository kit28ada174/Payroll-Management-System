import React from 'react';
import { Navbar as BSNavbar, Container, Dropdown } from 'react-bootstrap';
import { FaMoon, FaSun, FaUser, FaSignOutAlt } from 'react-icons/fa';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useNavigate } from 'react-router-dom';

const Navbar = () => {
    const { user, logout } = useAuth();
    const { darkMode, toggleTheme } = useTheme();
    const navigate = useNavigate();

    const handleLogout = async () => {
        await logout();
        navigate('/login');
    };

    return (
        <BSNavbar
            className="border-bottom position-fixed w-100 top-0"
            style={{ height: 'var(--navbar-height)', zIndex: 1050, backgroundColor: darkMode ? 'var(--card-dark)' : 'var(--card-light)' }}
        >
            <Container fluid className="px-4">
                <BSNavbar.Brand className="fw-bold text-gradient fs-4">
                    💼 Payroll System
                </BSNavbar.Brand>

                <div className="d-flex align-items-center gap-3">
                    {/* Theme Toggle */}
                    <button
                        className="btn btn-link text-decoration-none"
                        onClick={toggleTheme}
                        title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                    >
                        {darkMode ? <FaSun size={20} /> : <FaMoon size={20} />}
                    </button>

                    {/* User Dropdown */}
                    {user && (
                        <Dropdown align="end">
                            <Dropdown.Toggle
                                variant="link"
                                className="text-decoration-none text-dark d-flex align-items-center gap-2"
                                id="user-dropdown"
                            >
                                <div className="bg-primary bg-opacity-10 p-2 rounded-circle">
                                    <FaUser className="text-primary" />
                                </div>
                                <div className="text-start d-none d-md-block">
                                    <div className="fw-semibold small">{user.email}</div>
                                    <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                                        {user.role}
                                    </div>
                                </div>
                            </Dropdown.Toggle>

                            <Dropdown.Menu>
                                <Dropdown.Item onClick={() => navigate('/profile')}>
                                    <FaUser className="me-2" /> Profile
                                </Dropdown.Item>
                                <Dropdown.Divider />
                                <Dropdown.Item onClick={handleLogout} className="text-danger">
                                    <FaSignOutAlt className="me-2" /> Logout
                                </Dropdown.Item>
                            </Dropdown.Menu>
                        </Dropdown>
                    )}
                </div>
            </Container>
        </BSNavbar>
    );
};

export default Navbar;

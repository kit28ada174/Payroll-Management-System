import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    FaHome, FaUsers, FaMoneyBillWave, FaFileInvoiceDollar,
    FaCog, FaChartBar, FaUserTie, FaBars, FaTimes,
    FaGift, FaReceipt, FaHandHoldingUsd, FaClock,
    FaCalendarCheck, FaBullhorn, FaCheck, FaTools, FaCalendarAlt,
    FaWallet, FaHistory, FaPlus
} from 'react-icons/fa';
import { useAuth } from '../context/AuthContext';

const Sidebar = () => {
    const [collapsed, setCollapsed] = useState(false);
    const { user } = useAuth();

    const getMenuItems = () => {
        // Base items for everyone
        const menu = [
            { path: '/dashboard', icon: <FaHome />, label: 'Dashboard' },
        ];

        // Attendance Group
        if (user?.role !== 'SuperAdmin') {
            menu.push({ path: '/attendance', icon: <FaClock />, label: 'Clock In/Out', header: 'Attendance' });
            menu.push({ path: '/attendance/calendar', icon: <FaCalendarAlt />, label: 'Attendance Log' });
        }

        // Leaves Group
        if (user?.role !== 'SuperAdmin') {
            menu.push({ path: '/leaves', icon: <FaCalendarCheck />, label: 'Apply Leave', header: 'Time Off' });
            menu.push({ path: '/leaves/balance', icon: <FaWallet />, label: 'Leave Balance' });
            menu.push({ path: '/leaves/calendar', icon: <FaCalendarAlt />, label: 'Leave Calendar' });
        }

        // Announcements
        menu.push({ path: '/announcements', icon: <FaBullhorn />, label: 'Announcements', header: 'Company' });

        // Role specific additions
        const userRole = user?.role?.toLowerCase();
        if (userRole === 'admin' || userRole === 'hr' || userRole === 'superadmin') {
            if (userRole === 'superadmin') {
                menu.push({ path: '/users', icon: <FaUserTie />, label: 'User Admin', header: 'System' });
            }
            menu.push({ path: '/employees', icon: <FaUsers />, label: 'Employee List', header: 'Management' });
            if (userRole !== 'superadmin') {
                menu.push({ path: '/shifts', icon: <FaTools />, label: 'Shift Roster' });
            }
            menu.push({ path: '/leaves/approval', icon: <FaCheck />, label: 'Leave Approvals' });
            menu.push({ path: '/attendance/report', icon: <FaChartBar />, label: 'Att. Reports' });
            menu.push({ path: '/salary', icon: <FaMoneyBillWave />, label: 'Salary Mgmt' });
            menu.push({ path: '/payroll', icon: <FaFileInvoiceDollar />, label: 'Payroll Engine' });
            menu.push({ path: '/announcements/create', icon: <FaPlus />, label: 'New Announcement' });
        } else {
            // Employee Specific
            menu.push({ path: '/my-salary', icon: <FaMoneyBillWave />, label: 'Salary Structure', header: 'My Finance' });
            menu.push({ path: '/my-payslips', icon: <FaHistory />, label: 'Payslip History' });
        }

        // Finance (Advanced Payroll) for everyone
        menu.push({ path: '/bonuses', icon: <FaGift />, label: 'Bonuses', header: ['Admin', 'HR', 'SuperAdmin'].includes(user?.role) ? 'Advanced' : undefined });
        menu.push({ path: '/reimbursements', icon: <FaReceipt />, label: 'Reimbursements' });
        menu.push({ path: '/loans', icon: <FaHandHoldingUsd />, label: 'Loan Requests' });

        // Profile at the end
        menu.push({ path: '/profile', icon: <FaUserTie />, label: 'My Profile', header: 'Settings' });

        return menu;
    };

    const menuItems = getMenuItems();

    return (
        <>
            <motion.div
                className="sidebar border-end position-fixed h-100 shadow-sm"
                style={{
                    width: collapsed ? '80px' : 'var(--sidebar-width)',
                    top: 'var(--navbar-height)',
                    left: 0,
                    zIndex: 1000,
                    transition: 'width 0.3s ease',
                    background: 'var(--card-light)',
                    paddingBottom: '20px'
                }}
                initial={false}
                animate={{ width: collapsed ? 80 : 260 }}
            >
                <div className="p-3 d-flex justify-content-between align-items-center">
                    {!collapsed && <span className="fw-bold text-primary small">NAVIGATION</span>}
                    <button
                        className="btn btn-link text-decoration-none p-1 text-primary"
                        onClick={() => setCollapsed(!collapsed)}
                    >
                        {collapsed ? <FaBars size={20} /> : <FaTimes size={20} />}
                    </button>
                </div>

                <nav
                    className="nav flex-column px-2 custom-scrollbar"
                    style={{
                        maxHeight: 'calc(100vh - 150px)',
                        overflowY: 'auto'
                    }}
                >
                    {menuItems.map((item, index) => (
                        <React.Fragment key={index}>
                            {item.header && !collapsed && (
                                <div className="ps-3 mt-3 mb-1 text-primary fw-bold" style={{ fontSize: '0.7rem', letterSpacing: '1px' }}>
                                    {item.header.toUpperCase()}
                                </div>
                            )}
                            <NavLink
                                to={item.path}
                                className={({ isActive }) =>
                                    `nav-link d-flex align-items-center gap-3 px-3 py-2 rounded mb-1 ${isActive ? 'bg-primary text-white shadow-sm' : 'text-muted'
                                    }`
                                }
                                style={{
                                    transition: 'all 0.2s',
                                    fontSize: '0.9rem'
                                }}
                            >
                                <span style={{ fontSize: '1.1rem' }} className="d-flex align-items-center">{item.icon}</span>
                                <AnimatePresence>
                                    {!collapsed && (
                                        <motion.span
                                            initial={{ opacity: 0, width: 0 }}
                                            animate={{ opacity: 1, width: 'auto' }}
                                            exit={{ opacity: 0, width: 0 }}
                                            transition={{ duration: 0.2 }}
                                            className="text-nowrap"
                                        >
                                            {item.label}
                                        </motion.span>
                                    )}
                                </AnimatePresence>
                            </NavLink>
                        </React.Fragment>
                    ))}
                </nav>
            </motion.div>

            {/* Spacer for main content */}
            <div style={{ width: collapsed ? '80px' : 'var(--sidebar-width)' }}></div>
        </>
    );
};

export default Sidebar;

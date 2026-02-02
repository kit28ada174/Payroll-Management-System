import React, { useState, useEffect } from 'react';
import financeService from '../services/financeService';
import { useAuth } from '../context/AuthContext';
import { showToast } from '../components/Toast';
import { motion } from 'framer-motion';
import { FaHandHoldingUsd, FaPlus, FaCheck, FaTimes, FaChartPie } from 'react-icons/fa';

const LoanManager = () => {
    const { user } = useAuth();
    const userRole = user?.role?.toLowerCase();
    const isHR = userRole === 'hr';
    const isAdmin = userRole === 'admin';
    const isSuperAdmin = userRole === 'superadmin';
    const canManageLoans = isHR || isAdmin || isSuperAdmin;
    const [loans, setLoans] = useState([]);
    const [showModal, setShowModal] = useState(false);

    const [formData, setFormData] = useState({
        loanType: 'Personal',
        principalAmount: '',
        tenure: 12, // months
        reason: ''
    });

    useEffect(() => {
        if (user) {
            fetchLoans();
        }
    }, [user, canManageLoans]);

    const fetchLoans = async () => {
        try {
            const data = canManageLoans ? await financeService.getLoans() : await financeService.getMyLoans();
            setLoans(data.loans || []);
        } catch (error) {
            showToast('Failed to fetch loans', 'danger');
        }
    };

    // Debug info
    // console.log('User Role:', userRole);
    // console.log('Is SuperAdmin:', isSuperAdmin);
    // console.log('Can Manage:', canManageLoans);
    // console.log('Loans:', loans);

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await financeService.applyLoan(formData);
            showToast('Loan application submitted', 'success');
            setShowModal(false);
            fetchLoans();
        } catch (error) {
            showToast(error.response?.data?.message || 'Failed to apply for loan', 'danger');
        }
    };

    const handleVerify = async (id) => {
        try {
            await financeService.verifyLoan(id);
            showToast('Loan verified successfully', 'success');
            fetchLoans();
        } catch (error) {
            showToast('Failed to verify loan', 'danger');
        }
    };

    const handleApprove = async (id) => {
        try {
            await financeService.approveLoan(id);
            showToast('Loan approved', 'success');
            fetchLoans();
        } catch (error) {
            showToast(error.response?.data?.message || 'Failed to approve', 'danger');
        }
    };

    const handleDisburse = async (id) => {
        try {
            await financeService.disburseLoan(id);
            showToast('Loan disbursed successfully', 'success');
            fetchLoans();
        } catch (error) {
            showToast('Failed to disburse loan', 'danger');
        }
    };

    const handleReject = async (id) => {
        const reason = window.prompt('Please enter a reason for rejection:');
        if (!reason) return; // Cancel if no reason provided

        try {
            await financeService.rejectLoan(id, reason);
            showToast('Loan rejected', 'info');
            fetchLoans();
        } catch (error) {
            showToast('Failed to reject loan', 'danger');
        }
    };

    return (
        <div className="container py-4">
            <div className="d-flex justify-content-between align-items-center mb-4">
                <h2 className="fw-bold text-gradient">
                    <FaHandHoldingUsd className="me-2" />
                    Loan Management
                </h2>
                {!canManageLoans && (
                    <button
                        onClick={() => setShowModal(true)}
                        className="btn btn-gradient-primary d-flex align-items-center gap-2"
                    >
                        <FaPlus /> Apply for Loan
                    </button>
                )}
            </div>

            <div className="card shadow-sm border-0">
                <div className="card-body p-0">
                    <div className="table-responsive">
                        <table className="table table-hover mb-0 align-middle">
                            <thead className="bg-light">
                                <tr>
                                    <th>Employee</th>
                                    <th>Type</th>
                                    <th>Amount</th>
                                    <th>Period</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loans.length > 0 ? (
                                    loans.map((loan) => (
                                        <tr key={loan._id}>
                                            <td>
                                                <div className="d-flex align-items-center">
                                                    <div className="avatar px-2 py-1 bg-light rounded me-2 fw-bold text-primary">
                                                        {loan.employee?.firstName?.charAt(0) || 'U'}
                                                    </div>
                                                    <div>
                                                        <div className="fw-bold">{loan.employee?.firstName} {loan.employee?.lastName}</div>
                                                        <div className="small text-muted">{loan.employee?.employeeId}</div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td>
                                                <span className="fw-semibold">{loan.loanType}</span>
                                                <div className="small text-muted">{new Date(loan.createdAt).toLocaleDateString()}</div>
                                            </td>
                                            <td>
                                                <div className="fw-bold">₹{loan.principalAmount}</div>
                                                <div className="small text-muted">EMI: ₹{loan.emiAmount}</div>
                                            </td>
                                            <td>
                                                <span className="badge bg-light text-dark border">
                                                    {loan.tenure} Months
                                                </span>
                                            </td>
                                            <td>
                                                <span className={`badge ${loan.status === 'Approved' ? 'bg-success' :
                                                    loan.status === 'Verified' ? 'bg-info' :
                                                        loan.status === 'Active' ? 'bg-primary' :
                                                            loan.status === 'Disbursed' ? 'bg-primary' :
                                                                'bg-warning'}`}>
                                                    {loan.status}
                                                </span>
                                                {loan.verificationStatus === 'Verified' && loan.status === 'Pending' && (
                                                    <div className="small text-success mt-1"><FaCheck size={10} className="me-1" />Verified</div>
                                                )}
                                            </td>
                                            <td>
                                                <div className="d-flex gap-2">
                                                    {/* HR: Verify */}
                                                    {isHR && loan.status === 'Pending' && loan.verificationStatus !== 'Verified' && (
                                                        <button onClick={() => handleVerify(loan._id)} className="btn btn-sm btn-outline-info" title="Verify">
                                                            <FaCheck /> Verify
                                                        </button>
                                                    )}

                                                    {/* Admin/SuperAdmin: Approve */}
                                                    {((isAdmin || isSuperAdmin) && (loan.status === 'Pending' || loan.status === 'Verified')) && (
                                                        (isSuperAdmin || (isAdmin && loan.principalAmount <= 50000 && loan.tenure <= 12)) ? (
                                                            <button onClick={() => handleApprove(loan._id)} className="btn btn-sm btn-outline-success" title="Approve">
                                                                <FaCheck /> Approve
                                                            </button>
                                                        ) : (
                                                            <span className="badge bg-secondary">Requires Super Admin</span>
                                                        )
                                                    )}

                                                    {/* Admin/SuperAdmin: Disburse */}
                                                    {(isAdmin || isSuperAdmin) && loan.status === 'Approved' && (
                                                        <button onClick={() => handleDisburse(loan._id)} className="btn btn-sm btn-outline-primary" title="Disburse">
                                                            <FaHandHoldingUsd />
                                                        </button>
                                                    )}

                                                    {/* Reject (Available for all approvers if pending) */}
                                                    {(canManageLoans && (loan.status === 'Pending' || loan.status === 'Verified')) && (
                                                        <button onClick={() => handleReject(loan._id)} className="btn btn-sm btn-outline-danger" title="Reject">
                                                            <FaTimes />
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="6" className="text-center py-4 text-muted">
                                            No loan records found
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {showModal && (
                <div className="modal-backdrop-custom d-flex justify-content-center align-items-center">
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="glass-effect uiverse-card p-4 mx-3"
                        style={{ maxWidth: '400px', width: '100%' }}
                    >
                        <h4 className="fw-bold mb-4">Loan Application</h4>
                        <form onSubmit={handleSubmit}>
                            <div className="mb-3">
                                <label className="form-label small fw-semibold">Loan Type</label>
                                <select
                                    className="form-select"
                                    value={formData.loanType}
                                    onChange={(e) => setFormData({ ...formData, loanType: e.target.value })}
                                >
                                    <option>Personal</option>
                                    <option>Medical</option>
                                    <option>Education</option>
                                    <option>Housing</option>
                                </select>
                            </div>
                            <div className="mb-3">
                                <label className="form-label small fw-semibold">Amount (₹)</label>
                                <input
                                    type="number"
                                    className="form-control"
                                    placeholder="Enter amount (e.g. 50000)"
                                    value={formData.principalAmount}
                                    onChange={(e) => setFormData({ ...formData, principalAmount: e.target.value })}
                                    required
                                />
                            </div>
                            <div className="mb-3">
                                <label className="form-label small fw-semibold">Tenure (Months)</label>
                                <input
                                    type="number"
                                    className="form-control"
                                    placeholder="e.g. 12"
                                    value={formData.tenure}
                                    onChange={(e) => setFormData({ ...formData, tenure: e.target.value })}
                                    required
                                />
                            </div>
                            <div className="mb-4">
                                <label className="form-label small fw-semibold">Reason</label>
                                <textarea
                                    className="form-control"
                                    placeholder="Reason for loan request..."
                                    rows="3"
                                    value={formData.reason}
                                    onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                                    required
                                ></textarea>
                            </div>
                            <div className="d-flex justify-content-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => setShowModal(false)}
                                    className="btn btn-light"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="btn btn-gradient-primary px-4"
                                >
                                    Apply
                                </button>
                            </div>
                        </form>
                    </motion.div>
                </div>
            )}
        </div>
    );
};

export default LoanManager;

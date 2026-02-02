import React, { useState, useEffect } from 'react';
import financeService from '../services/financeService';
import { useAuth } from '../context/AuthContext';
import { showToast } from '../components/Toast';
import FileUpload from '../components/FileUpload';
import { motion } from 'framer-motion';
import { FaFileInvoiceDollar, FaPlus, FaCheck, FaTimes, FaThumbsUp } from 'react-icons/fa';

const ReimbursementManager = () => {
    const { user } = useAuth();
    const userRole = user?.role?.toLowerCase(); // robust check
    const isAdmin = userRole === 'admin' || userRole === 'hr' || userRole === 'superadmin';
    const [claims, setClaims] = useState([]);
    const [showModal, setShowModal] = useState(false);

    const [formData, setFormData] = useState({
        employee: '',
        reimbursementType: 'Travel',
        amount: '',
        billDate: '',
        description: '',
        attachments: []
    });

    useEffect(() => {
        fetchClaims();
    }, []);

    const fetchClaims = async () => {
        try {
            const data = isAdmin ? await financeService.getReimbursements() : await financeService.getMyReimbursements();
            setClaims(data.reimbursements || []);
        } catch (error) {
            showToast('Failed to fetch claims', 'danger');
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const data = new FormData();
        if (isAdmin && formData.employee) {
            data.append('employee', formData.employee);
        }
        data.append('reimbursementType', formData.reimbursementType);
        data.append('amount', formData.amount);
        data.append('billDate', formData.billDate);
        data.append('description', formData.description);

        // Append files
        if (formData.attachments && formData.attachments.length > 0) {
            // This assumes FileUpload component returns array of File objects or wehandle it here
            // For this simplified example, let's assume we implement file handling properly later
            // or if FileUpload handles it.
            // Ideally formData.attachments should be File objects.
            for (let i = 0; i < formData.attachments.length; i++) {
                data.append('attachments', formData.attachments[i]);
            }
        }

        try {
            await financeService.createReimbursement(data);
            showToast('Claim submitted successfully', 'success');
            setShowModal(false);
            fetchClaims();
        } catch (error) {
            showToast(error.response?.data?.message || 'Failed to submit claim', 'danger');
        }
    };

    const handleApprove = async (id) => {
        try {
            await financeService.approveReimbursement(id);
            showToast('Approved', 'success');
            fetchClaims();
        } catch (error) {
            showToast(error.response?.data?.message || 'Failed to approve', 'danger');
        }
    };

    const handleRecommend = async (id) => {
        try {
            await financeService.recommendReimbursement(id);
            showToast('Recommended', 'success');
            fetchClaims();
        } catch (error) {
            showToast('Failed to recommend', 'danger');
        }
    };


    return (
        <div className="container py-4">
            <div className="d-flex justify-content-between align-items-center mb-4">
                <h2 className="fw-bold text-gradient">
                    <FaFileInvoiceDollar className="me-2" />
                    Reimbursements
                </h2>
                <button
                    onClick={() => setShowModal(true)}
                    className="btn btn-gradient-primary d-flex align-items-center gap-2"
                >
                    <FaPlus /> {isAdmin ? 'Give Reimbursement' : 'New Claim'}
                </button>
            </div>

            <div className="row g-4">
                {claims.map((claim, index) => (
                    <div key={claim._id} className="col-md-6 col-lg-4">
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.3, delay: index * 0.1 }}
                            className="payslip-card h-100"
                        >
                            <div className="d-flex justify-content-between align-items-start mb-3">
                                <div>
                                    <h5 className="fw-bold mb-0">{claim.reimbursementType}</h5>
                                    <span className="text-muted small">
                                        {new Date(claim.billDate).toLocaleDateString()}
                                    </span>
                                </div>
                                <span className={`badge ${claim.status === 'Approved' || claim.status === 'Paid' ? 'bg-success' :
                                        claim.status === 'Pending' ? 'bg-warning' :
                                            claim.status === 'Recommended' ? 'bg-info' : 'bg-danger'
                                    }`}>
                                    {claim.status}
                                </span>
                            </div>

                            <div className="mb-4">
                                <h3 className="text-primary fw-bold mb-1">₹{claim.amount}</h3>
                                <p className="text-muted small mb-0">{claim.description}</p>
                                {isAdmin && (
                                    <div className="mt-2 pt-2 border-top">
                                        <p className="text-muted small mb-0">Requested by: <strong>{claim.employee?.firstName} {claim.employee?.lastName}</strong></p>
                                    </div>
                                )}
                            </div>

                            {isAdmin && (
                                <div className="d-flex gap-2">
                                    {/* Recommend Button for HR */}
                                    {userRole === 'hr' && claim.status === 'Pending' && (
                                        <button
                                            onClick={() => handleRecommend(claim._id)}
                                            className="btn btn-sm btn-info text-white flex-grow-1 d-flex align-items-center justify-content-center gap-1"
                                        >
                                            <FaThumbsUp /> Recommend
                                        </button>
                                    )}

                                    {/* Approve Button */}
                                    {claim.status !== 'Approved' && claim.status !== 'Paid' && claim.status !== 'Rejected' && (
                                        (userRole === 'superadmin' ||
                                            (userRole === 'admin' && claim.amount <= 10000) ||
                                            (userRole === 'admin' && claim.status === 'Recommended' && claim.amount <= 10000)) ? (
                                            // HR cannot approve, they recommend. If they see this block it means they are not HR or status not pending, wait.
                                            // Correction: HR should ONLY see Recommend if pending. They technically have approve permission in backend but logically we want recommend.
                                            // If user is Admin/SuperAdmin, show Approve.
                                            userRole !== 'hr' && (
                                                <button
                                                    onClick={() => handleApprove(claim._id)}
                                                    className="btn btn-sm btn-success flex-grow-1 d-flex align-items-center justify-content-center gap-1"
                                                >
                                                    <FaCheck /> Approve
                                                </button>
                                            )
                                        ) : (
                                            userRole === 'admin' && claim.amount > 10000 ? (
                                                <span className="badge bg-secondary flex-grow-1 d-flex align-items-center justify-content-center">
                                                    Requires Super Admin
                                                </span>
                                            ) : null
                                        )
                                    )}

                                    {/* Reject Button (All Admins can reject) */}
                                    {claim.status !== 'Rejected' && claim.status !== 'Paid' && claim.status !== 'Approved' && (
                                        <button className="btn btn-sm btn-danger flex-grow-1 d-flex align-items-center justify-content-center gap-1">
                                            <FaTimes /> Reject
                                        </button>
                                    )}
                                </div>
                            )}
                        </motion.div>
                    </div>
                ))}
            </div>

            {showModal && (
                <div className="modal-backdrop-custom d-flex justify-content-center align-items-center">
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="glass-effect uiverse-card p-4 mx-3"
                        style={{ maxWidth: '450px', width: '100%' }}
                    >
                        <h4 className="fw-bold mb-4">{isAdmin ? 'Give Reimbursement' : 'Submit Claim'}</h4>
                        <form onSubmit={handleSubmit}>
                            {isAdmin && (
                                <div className="mb-3">
                                    <label className="form-label small fw-semibold">Employee ID</label>
                                    <input
                                        type="text"
                                        className="form-control"
                                        placeholder="Enter Employee ID (e.g., EMP001)"
                                        value={formData.employee}
                                        onChange={(e) => setFormData({ ...formData, employee: e.target.value })}
                                        required
                                    />
                                </div>
                            )}
                            <div className="mb-3">
                                <label className="form-label small fw-semibold">Type</label>
                                <select
                                    className="form-select"
                                    value={formData.reimbursementType}
                                    onChange={(e) => setFormData({ ...formData, reimbursementType: e.target.value })}
                                >
                                    <option>Travel</option>
                                    <option>Medical</option>
                                    <option>Food</option>
                                    <option>Internet</option>
                                    <option>Other</option>
                                </select>
                            </div>
                            <div className="mb-3">
                                <label className="form-label small fw-semibold">Amount (₹)</label>
                                <input
                                    type="number"
                                    className="form-control"
                                    placeholder="Enter amount (e.g. 500)"
                                    value={formData.amount}
                                    onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                                    required
                                />
                            </div>
                            <div className="mb-3">
                                <label className="form-label small fw-semibold">Bill Date</label>
                                <input
                                    type="date"
                                    className="form-control"
                                    value={formData.billDate}
                                    onChange={(e) => setFormData({ ...formData, billDate: e.target.value })}
                                    required
                                />
                            </div>
                            <div className="mb-4">
                                <label className="form-label small fw-semibold">Description</label>
                                <textarea
                                    className="form-control"
                                    placeholder="Describe the expense..."
                                    rows="3"
                                    value={formData.description}
                                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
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
                                    Submit
                                </button>
                            </div>
                        </form>
                    </motion.div>
                </div>
            )}

        </div>
    );
};

export default ReimbursementManager;

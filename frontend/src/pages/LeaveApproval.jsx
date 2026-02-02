import { useState, useEffect, useContext } from 'react';
import { Container, Row, Col, Card, Table, Button, Badge, Form, Modal } from 'react-bootstrap';
import { FaCheck, FaTimes, FaComment } from 'react-icons/fa';
import { motion } from 'framer-motion';
import { getPendingLeaves, approveLeave, rejectLeave, addLeaveComment } from '../services/leaveService';
import { useAuth } from '../context/AuthContext';

const LeaveApproval = () => {
    const { user } = useAuth();
    const [leaves, setLeaves] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedLeave, setSelectedLeave] = useState(null);
    const [showModal, setShowModal] = useState(false);
    const [action, setAction] = useState('');
    const [comment, setComment] = useState('');
    const [rejectionReason, setRejectionReason] = useState('');

    useEffect(() => {
        if (['HR', 'Admin', 'SuperAdmin'].includes(user.role)) {
            fetchPendingLeaves();
        }
    }, [user]);

    const fetchPendingLeaves = async () => {
        try {
            const data = await getPendingLeaves();
            setLeaves(data.leaves);
        } catch (error) {
            console.error('Error fetching pending leaves:', error);
            toast.error('Failed to load pending leaves');
        } finally {
            setLoading(false);
        }
    };

    // Filter leaves based on role hierarchy
    const filteredLeaves = leaves.filter(leave => {
        const requesterRole = leave.employee?.user?.role;

        if (user.role === 'SuperAdmin') {
            // Super Admin only approves Admin leaves
            return requesterRole === 'Admin';
        } else {
            // Admins/HR approve everyone EXCEPT Admins
            return requesterRole !== 'Admin';
        }
    });

    const handleApprove = async (leave) => {
        setSelectedLeave(leave);
        setAction('approve');
        setShowModal(true);
    };

    const handleReject = async (leave) => {
        setSelectedLeave(leave);
        setAction('reject');
        setShowModal(true);
    };

    const handleSubmit = async () => {
        try {
            if (action === 'approve') {
                await approveLeave(selectedLeave._id, comment);
                toast.success('Leave approved successfully!');
            } else {
                if (!rejectionReason.trim()) {
                    toast.error('Please provide a rejection reason');
                    return;
                }
                await rejectLeave(selectedLeave._id, rejectionReason);
                toast.success('Leave rejected');
            }

            setShowModal(false);
            setComment('');
            setRejectionReason('');
            fetchPendingLeaves();
        } catch (error) {
            toast.error(error.response?.data?.message || `Failed to ${action} leave`);
        }
    };

    if (user.role !== 'HR' && user.role !== 'Admin' && user.role !== 'SuperAdmin') {
        return (
            <Container className="mt-4">
                <Card className="text-center py-5">
                    <Card.Body>
                        <h5 className="text-muted">Access Denied</h5>
                        <p>Only HR and Admin can access this page.</p>
                    </Card.Body>
                </Card>
            </Container>
        );
    }

    return (
        <Container className="mt-4">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
            >
                <h2 className="mb-4">Leave Approval</h2>

                {loading ? (
                    <div className="text-center py-5">
                        <div className="spinner-border text-primary" role="status">
                            <span className="visually-hidden">Loading...</span>
                        </div>
                    </div>
                ) : filteredLeaves.length === 0 ? (
                    <Card className="text-center py-5">
                        <Card.Body>
                            <h5 className="text-muted">No Pending Leaves</h5>
                            <p>All leave applications have been processed.</p>
                        </Card.Body>
                    </Card>
                ) : (
                    <Row>
                        {filteredLeaves.map((leave) => (
                            <Col md={12} key={leave._id} className="mb-3">
                                <Card className="shadow-sm">
                                    <Card.Body>
                                        <Row>
                                            <Col md={8}>
                                                <h5>
                                                    {leave.employee?.firstName} {leave.employee?.lastName}
                                                    <Badge bg="info" className="ms-2">{leave.leaveType}</Badge>
                                                </h5>
                                                <p className="mb-2">
                                                    <strong>Duration:</strong> {new Date(leave.startDate).toLocaleDateString()} to {new Date(leave.endDate).toLocaleDateString()} ({leave.days} days)
                                                </p>
                                                <p className="mb-2">
                                                    <strong>Reason:</strong> {leave.reason}
                                                </p>
                                                {leave.isEmergency && (
                                                    <Badge bg="danger" className="mb-2">Emergency Leave</Badge>
                                                )}
                                                {leave.contactDuringLeave?.phone && (
                                                    <p className="mb-2 small text-muted">
                                                        <strong>Contact:</strong> {leave.contactDuringLeave.phone}
                                                    </p>
                                                )}
                                                <p className="mb-0 small text-muted">
                                                    Applied on: {new Date(leave.createdAt).toLocaleString()}
                                                </p>
                                            </Col>
                                            <Col md={4} className="text-end">
                                                <div className="d-grid gap-2">
                                                    <Button
                                                        variant="success"
                                                        onClick={() => handleApprove(leave)}
                                                    >
                                                        <FaCheck className="me-2" />
                                                        Approve
                                                    </Button>
                                                    <Button
                                                        variant="danger"
                                                        onClick={() => handleReject(leave)}
                                                    >
                                                        <FaTimes className="me-2" />
                                                        Reject
                                                    </Button>
                                                </div>
                                            </Col>
                                        </Row>
                                    </Card.Body>
                                </Card>
                            </Col>
                        ))}
                    </Row>
                )}

                {/* Approval/Rejection Modal */}
                <Modal show={showModal} onHide={() => setShowModal(false)}>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            {action === 'approve' ? 'Approve Leave' : 'Reject Leave'}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedLeave && (
                            <>
                                <p>
                                    <strong>Employee:</strong> {selectedLeave.employee?.firstName} {selectedLeave.employee?.lastName}
                                </p>
                                <p>
                                    <strong>Leave Type:</strong> {selectedLeave.leaveType}
                                </p>
                                <p>
                                    <strong>Duration:</strong> {selectedLeave.days} days
                                </p>

                                {action === 'approve' ? (
                                    <Form.Group>
                                        <Form.Label>Comment (Optional)</Form.Label>
                                        <Form.Control
                                            as="textarea"
                                            rows={3}
                                            value={comment}
                                            onChange={(e) => setComment(e.target.value)}
                                            placeholder="Add any comments..."
                                        />
                                    </Form.Group>
                                ) : (
                                    <Form.Group>
                                        <Form.Label>Rejection Reason *</Form.Label>
                                        <Form.Control
                                            as="textarea"
                                            rows={3}
                                            value={rejectionReason}
                                            onChange={(e) => setRejectionReason(e.target.value)}
                                            placeholder="Please provide a reason for rejection..."
                                            required
                                        />
                                    </Form.Group>
                                )}
                            </>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant={action === 'approve' ? 'success' : 'danger'}
                            onClick={handleSubmit}
                        >
                            {action === 'approve' ? 'Approve' : 'Reject'}
                        </Button>
                    </Modal.Footer>
                </Modal>
            </motion.div>
        </Container>
    );
};

export default LeaveApproval;

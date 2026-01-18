import { useState, useEffect, useContext } from 'react';
import { Container, Row, Col, Card, Form, Button, Table, Badge, Alert } from 'react-bootstrap';
import { FaCalendarAlt, FaFileAlt } from 'react-icons/fa';
import { motion } from 'framer-motion';
import { applyLeave, getMyLeaves, getMyLeaveBalance, cancelLeave } from '../services/leaveService';
import { toast } from 'react-toastify';
import { useAuth } from '../context/AuthContext';

const LeaveApplication = () => {
    const { user } = useAuth();
    const [formData, setFormData] = useState({
        leaveType: 'Casual',
        startDate: '',
        endDate: '',
        reason: '',
        isEmergency: false,
        contactDuringLeave: {
            phone: '',
            address: ''
        }
    });
    const [leaves, setLeaves] = useState([]);
    const [balance, setBalance] = useState(null);
    const [loading, setLoading] = useState(false);
    const [fetchingData, setFetchingData] = useState(true);
    const [loadingBalance, setLoadingBalance] = useState(true);

    useEffect(() => {
        fetchLeaves();
        fetchBalance();
    }, []);

    const fetchLeaves = async () => {
        try {
            const data = await getMyLeaves();
            setLeaves(data.leaves);
        } catch (error) {
            console.error('Error fetching leaves:', error);
            toast.error('Failed to fetch leave history');
        } finally {
            setFetchingData(false);
        }
    };

    const fetchBalance = async () => {
        try {
            setLoadingBalance(true);
            const data = await getMyLeaveBalance(new Date().getFullYear());
            setBalance(data.leaveBalance);
        } catch (error) {
            console.error('Error fetching balance:', error);
            // Initialize with empty balance to prevent UI issues if fetch fails
            setBalance({});
        } finally {
            setLoadingBalance(false);
        }
    };

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));
    };

    const handleContactChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            contactDuringLeave: {
                ...prev.contactDuringLeave,
                [name]: value
            }
        }));
    };

    const calculateDays = () => {
        if (formData.startDate && formData.endDate) {
            const start = new Date(formData.startDate);
            const end = new Date(formData.endDate);
            const diffTime = Math.abs(end - start);
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
            return diffDays;
        }
        return 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        // Validation
        if (new Date(formData.startDate) > new Date(formData.endDate)) {
            toast.error('End date must be after start date');
            return;
        }

        setLoading(true);

        try {
            await applyLeave(formData);
            toast.success('Leave application submitted successfully!');

            // Reset form
            setFormData({
                leaveType: 'Casual',
                startDate: '',
                endDate: '',
                reason: '',
                isEmergency: false,
                contactDuringLeave: { phone: '', address: '' }
            });

            fetchLeaves();
            fetchBalance();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to apply leave');
        } finally {
            setLoading(false);
        }
    };

    const handleCancel = async (id) => {
        if (window.confirm('Are you sure you want to cancel this leave?')) {
            try {
                await cancelLeave(id);
                toast.success('Leave cancelled successfully');
                fetchLeaves();
                fetchBalance();
            } catch (error) {
                toast.error(error.response?.data?.message || 'Failed to cancel leave');
            }
        }
    };

    const getStatusBadge = (status) => {
        const badges = {
            'Pending': 'warning',
            'Approved': 'success',
            'Rejected': 'danger',
            'Cancelled': 'secondary'
        };
        return badges[status] || 'secondary';
    };

    if (!user?.employee?._id) {
        return (
            <Container className="mt-4">
                <Alert variant="info" className="shadow-sm">
                    <h4><FaCalendarAlt className="me-2" />System Account</h4>
                    <p>
                        You are logged in as a <strong>{user?.role}</strong> (System User).
                    </p>
                    <hr />
                    <p className="mb-0">
                        Leave Application is only available for employees with a registered profile.
                        <br />
                        As an Admin/HR, you can <strong>Manage Leaves</strong> from your Dashboard.
                    </p>
                </Alert>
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
                <h2 className="mb-4">
                    <FaCalendarAlt className="me-2" />
                    Leave Application
                </h2>

                <Row>
                    <Col lg={8}>
                        {/* Application Form */}
                        <Card className="shadow-sm mb-4">
                            <Card.Header className="bg-primary text-white">
                                <h5 className="mb-0">Apply for Leave</h5>
                            </Card.Header>
                            <Card.Body>
                                <Form onSubmit={handleSubmit}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Leave Type *</Form.Label>
                                        <Form.Select
                                            name="leaveType"
                                            value={formData.leaveType}
                                            onChange={handleChange}
                                            required
                                        >
                                            <option value="Casual">Casual Leave</option>
                                            <option value="Sick">Sick Leave</option>
                                            <option value="Earned">Earned Leave</option>
                                            <option value="Maternity">Maternity Leave</option>
                                            <option value="Paternity">Paternity Leave</option>
                                            <option value="Unpaid">Unpaid Leave</option>
                                            <option value="Compensatory">Compensatory Off</option>
                                        </Form.Select>
                                    </Form.Group>

                                    <Row>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Start Date *</Form.Label>
                                                <Form.Control
                                                    type="date"
                                                    name="startDate"
                                                    value={formData.startDate}
                                                    onChange={handleChange}
                                                    min={new Date().toISOString().split('T')[0]}
                                                    required
                                                />
                                            </Form.Group>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>End Date *</Form.Label>
                                                <Form.Control
                                                    type="date"
                                                    name="endDate"
                                                    value={formData.endDate}
                                                    onChange={handleChange}
                                                    min={formData.startDate || new Date().toISOString().split('T')[0]}
                                                    required
                                                />
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    {formData.startDate && formData.endDate && (
                                        <Alert variant="info" className="mb-3">
                                            <strong>Duration:</strong> {calculateDays()} day(s)
                                        </Alert>
                                    )}

                                    <Form.Group className="mb-3">
                                        <Form.Label>Reason *</Form.Label>
                                        <Form.Control
                                            as="textarea"
                                            rows={3}
                                            name="reason"
                                            value={formData.reason}
                                            onChange={handleChange}
                                            placeholder="Please provide a reason for your leave..."
                                            required
                                        />
                                    </Form.Group>

                                    <Form.Group className="mb-3">
                                        <Form.Label>Contact Phone During Leave</Form.Label>
                                        <Form.Control
                                            type="tel"
                                            name="phone"
                                            value={formData.contactDuringLeave.phone}
                                            onChange={handleContactChange}
                                            placeholder="Enter contact number"
                                        />
                                    </Form.Group>

                                    <Form.Group className="mb-3">
                                        <Form.Label>Address During Leave</Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="address"
                                            value={formData.contactDuringLeave.address}
                                            onChange={handleContactChange}
                                            placeholder="Enter address where you'll be staying"
                                        />
                                    </Form.Group>

                                    <Form.Check
                                        type="checkbox"
                                        name="isEmergency"
                                        label="This is an emergency leave"
                                        checked={formData.isEmergency}
                                        onChange={handleChange}
                                        className="mb-3"
                                    />

                                    <div className="d-grid gap-2">
                                        <Button type="submit" variant="primary" size="lg" disabled={loading}>
                                            {loading ? 'Submitting...' : 'Submit Application'}
                                        </Button>
                                    </div>
                                </Form>
                            </Card.Body>
                        </Card>

                        {/* Leave History */}
                        <Card className="shadow-sm">
                            <Card.Header>
                                <h5 className="mb-0">
                                    <FaFileAlt className="me-2" />
                                    My Leave History
                                </h5>
                            </Card.Header>
                            <Card.Body>
                                {fetchingData ? (
                                    <div className="text-center py-4">
                                        <div className="spinner-border text-primary" role="status">
                                            <span className="visually-hidden">Loading...</span>
                                        </div>
                                    </div>
                                ) : leaves.length === 0 ? (
                                    <Alert variant="info">No leave applications found.</Alert>
                                ) : (
                                    <div className="table-responsive">
                                        <Table hover>
                                            <thead>
                                                <tr>
                                                    <th>Type</th>
                                                    <th>From</th>
                                                    <th>To</th>
                                                    <th>Days</th>
                                                    <th>Reason</th>
                                                    <th>Status</th>
                                                    <th>Action</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {leaves.map((leave) => (
                                                    <tr key={leave._id}>
                                                        <td>{leave.leaveType}</td>
                                                        <td>{new Date(leave.startDate).toLocaleDateString()}</td>
                                                        <td>{new Date(leave.endDate).toLocaleDateString()}</td>
                                                        <td>{leave.days}</td>
                                                        <td>
                                                            <small className="text-truncate d-inline-block" style={{ maxWidth: '150px' }}>
                                                                {leave.reason}
                                                            </small>
                                                        </td>
                                                        <td>
                                                            <Badge bg={getStatusBadge(leave.status)}>
                                                                {leave.status}
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            {leave.status === 'Pending' && (
                                                                <Button
                                                                    size="sm"
                                                                    variant="outline-danger"
                                                                    onClick={() => handleCancel(leave._id)}
                                                                >
                                                                    Cancel
                                                                </Button>
                                                            )}
                                                            {leave.status === 'Rejected' && leave.rejectedReason && (
                                                                <small className="text-danger">
                                                                    {leave.rejectedReason}
                                                                </small>
                                                            )}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </Table>
                                    </div>
                                )}
                            </Card.Body>
                        </Card>
                    </Col>

                    {/* Leave Balance Sidebar */}
                    <Col lg={4}>
                        <Card className="shadow-sm sticky-top" style={{ top: '20px' }}>
                            <Card.Header className="bg-success text-white">
                                <h5 className="mb-0">Leave Balance</h5>
                            </Card.Header>
                            <Card.Body>
                                {loadingBalance ? (
                                    <div className="text-center py-4">
                                        <div className="spinner-border text-success" role="status">
                                            <span className="visually-hidden">Loading...</span>
                                        </div>
                                    </div>
                                ) : balance ? (
                                    <>
                                        {Object.entries(balance)
                                            .filter(([key]) =>
                                                !['id', '_id', 'employee', 'year', 'carryForward', 'lastUpdated', 'createdAt', 'updatedAt', '__v'].includes(key)
                                            )
                                            .map(([type, data]) => (
                                                <div key={type} className="mb-4">
                                                    <h6 className="text-capitalize mb-2">{type} Leave</h6>
                                                    <div className="d-flex justify-content-between mb-1">
                                                        <small>Total: {data?.total || 0}</small>
                                                        <small>Used: {data?.used || 0}</small>
                                                        <small className="text-success fw-bold">
                                                            Available: {data?.available || 0}
                                                        </small>
                                                    </div>
                                                    <div className="progress" style={{ height: '8px' }}>
                                                        <div
                                                            className={`progress-bar ${data?.available < 3 ? 'bg-danger' : 'bg-success'}`}
                                                            style={{ width: `${((data?.total - data?.used) / data?.total) * 100}%` }}
                                                        />
                                                    </div>
                                                </div>
                                            ))}

                                        {balance.carryForward && (balance.carryForward.casual > 0 || balance.carryForward.earned > 0) && (
                                            <Alert variant="info" className="mt-3">
                                                <small>
                                                    <strong>Carry Forward:</strong><br />
                                                    {balance.carryForward.casual > 0 && `Casual: ${balance.carryForward.casual} `}
                                                    {balance.carryForward.earned > 0 && `Earned: ${balance.carryForward.earned}`}
                                                </small>
                                            </Alert>
                                        )}
                                    </>
                                ) : (
                                    <Alert variant="warning">Unable to load leave balance.</Alert>
                                )}
                            </Card.Body>
                        </Card>
                    </Col>
                </Row>
            </motion.div>
        </Container>
    );
};

export default LeaveApplication;

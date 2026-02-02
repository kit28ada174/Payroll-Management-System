import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Table, Button, Modal, Form, Badge } from 'react-bootstrap';
import { FaPlus, FaCheck, FaMoneyBillWave, FaThumbsUp } from 'react-icons/fa';
import financeService from '../services/financeService';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';
import { formatCurrency, getStatusColor } from '../utils/helpers';
import SkeletonLoader from '../components/SkeletonLoader';

const BonusDashboard = () => {
    const { user } = useAuth();
    const userRole = user?.role?.toLowerCase();
    const isAdmin = userRole === 'admin' || userRole === 'hr' || userRole === 'superadmin';

    const [bonuses, setBonuses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);

    // Form State
    const [formData, setFormData] = useState({
        employee: '',
        bonusType: 'Performance',
        amount: '',
        month: new Date().getMonth() + 1,
        year: new Date().getFullYear(),
        reason: ''
    });

    useEffect(() => {
        fetchBonuses();
    }, []);

    const fetchBonuses = async () => {
        try {
            setLoading(true);
            const data = isAdmin ? await financeService.getBonuses() : await financeService.getMyBonuses();
            setBonuses(data.bonuses || []);
        } catch (error) {
            toast.error('Failed to fetch bonuses');
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await financeService.createBonus(formData);
            toast.success('Bonus awarded successfully');
            setShowModal(false);
            fetchBonuses();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to create bonus');
        }
    };

    const handleApprove = async (id) => {
        try {
            await financeService.approveBonus(id);
            toast.success('Bonus approved');
            fetchBonuses();
        } catch (error) {
            toast.error('Failed to approve');
        }
    };

    const handleRecommend = async (id) => {
        try {
            await financeService.recommendBonus(id);
            toast.success('Bonus recommended');
            fetchBonuses();
        } catch (error) {
            toast.error('Failed to recommend');
        }
    };

    return (
        <Container fluid className="p-4">
            <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                    <h2 className="fw-bold">Bonus Management</h2>
                    <p className="text-muted">Manage employee bonuses and incentives</p>
                </div>
                {isAdmin && (
                    <Button variant="primary" onClick={() => setShowModal(true)}>
                        <FaPlus className="me-2" /> Award Bonus
                    </Button>
                )}
            </div>

            <Card className="shadow-sm border-0">
                <Card.Body>
                    {loading ? (
                        <SkeletonLoader type="table" rows={5} />
                    ) : (
                        <div className="table-responsive">
                            <Table hover>
                                <thead className="bg-light">
                                    <tr>
                                        <th>Employee</th>
                                        <th>Type</th>
                                        <th>Amount</th>
                                        <th>Period</th>
                                        <th>Status</th>
                                        {isAdmin && <th>Actions</th>}
                                    </tr>
                                </thead>
                                <tbody>
                                    {bonuses.length > 0 ? (
                                        bonuses.map((bonus) => (
                                            <tr key={bonus._id}>
                                                <td>
                                                    <div className="fw-semibold">
                                                        {bonus.employee?.firstName} {bonus.employee?.lastName}
                                                    </div>
                                                    <small className="text-muted">{bonus.employee?.employeeId}</small>
                                                </td>
                                                <td>{bonus.bonusType}</td>
                                                <td className="fw-bold text-success">
                                                    {bonus.bonusType === 'Points'
                                                        ? `${bonus.amount} Pts`
                                                        : formatCurrency(bonus.amount)
                                                    }
                                                </td>
                                                <td>{bonus.month}/{bonus.year}</td>
                                                <td>
                                                    <Badge bg={getStatusColor(bonus.status)}>
                                                        {bonus.status}
                                                    </Badge>
                                                </td>
                                                {isAdmin && (
                                                    <td>
                                                        {bonus.status === 'Pending' && (
                                                            <>
                                                                {userRole === 'hr' && (
                                                                    <Button
                                                                        size="sm"
                                                                        variant="outline-info"
                                                                        className="me-2"
                                                                        onClick={() => handleRecommend(bonus._id)}
                                                                    >
                                                                        <FaThumbsUp className="me-1" /> Recommend
                                                                    </Button>
                                                                )}

                                                                {userRole !== 'hr' && (
                                                                    ((userRole === 'admin' && bonus.amount <= 20000) || userRole === 'superadmin') ? (
                                                                        <Button
                                                                            size="sm"
                                                                            variant="outline-success"
                                                                            onClick={() => handleApprove(bonus._id)}
                                                                        >
                                                                            <FaCheck className="me-1" /> Approve
                                                                        </Button>
                                                                    ) : (
                                                                        <Badge bg="secondary">Requires Super Admin</Badge>
                                                                    )
                                                                )}
                                                            </>
                                                        )}
                                                        {bonus.status === 'Recommended' && userRole !== 'hr' && (
                                                            ((userRole === 'admin' && bonus.amount <= 20000) || userRole === 'superadmin') ? (
                                                                <Button
                                                                    size="sm"
                                                                    variant="outline-success"
                                                                    onClick={() => handleApprove(bonus._id)}
                                                                >
                                                                    <FaCheck className="me-1" /> Approve
                                                                </Button>
                                                            ) : (
                                                                <Badge bg="secondary">Requires Super Admin</Badge>
                                                            )
                                                        )}
                                                    </td>
                                                )}
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan={isAdmin ? 6 : 5} className="text-center py-4 text-muted">
                                                No bonus records found
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </Table>
                        </div>
                    )}
                </Card.Body>
            </Card>

            {/* Modal */}
            <Modal show={showModal} onHide={() => setShowModal(false)}>
                <Modal.Header closeButton>
                    <Modal.Title>Award Bonus</Modal.Title>
                </Modal.Header>
                <Form onSubmit={handleSubmit}>
                    <Modal.Body>
                        <Form.Group className="mb-3">
                            <Form.Label>Employee ID</Form.Label>
                            <Form.Control
                                type="text"
                                placeholder="Enter Employee ID (e.g., EMP001)"
                                value={formData.employee}
                                onChange={(e) => setFormData({ ...formData, employee: e.target.value })}
                                required
                            />
                        </Form.Group>
                        <Form.Group className="mb-3">
                            <Form.Label>Bonus Type</Form.Label>
                            <Form.Select
                                value={formData.bonusType}
                                onChange={(e) => setFormData({ ...formData, bonusType: e.target.value })}
                            >
                                <option>Performance</option>
                                <option>Referral</option>
                                <option>Festival</option>
                                <option>Joining</option>
                                <option>Points</option>
                            </Form.Select>
                        </Form.Group>
                        <Form.Group className="mb-3">
                            <Form.Label>{formData.bonusType === 'Points' ? 'Points' : 'Amount (₹)'}</Form.Label>
                            <Form.Control
                                type="number"
                                placeholder={formData.bonusType === 'Points' ? 'Enter points' : 'Enter amount'}
                                value={formData.amount}
                                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                                required
                            />
                        </Form.Group>
                        <Form.Group className="mb-3">
                            <Form.Label>Reason / Note</Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={2}
                                value={formData.reason}
                                onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                            />
                        </Form.Group>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowModal(false)}>
                            Cancel
                        </Button>
                        <Button variant="primary" type="submit">
                            Award Bonus
                        </Button>
                    </Modal.Footer>
                </Form>
            </Modal>
        </Container>
    );
};

export default BonusDashboard;

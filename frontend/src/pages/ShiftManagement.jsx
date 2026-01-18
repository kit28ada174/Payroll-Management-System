import { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Table, Button, Form, Modal, Badge } from 'react-bootstrap';
import { FaClock, FaPlus, FaEdit, FaTrash } from 'react-icons/fa';
import { motion } from 'framer-motion';
import { getShifts, createShift, updateShift, deleteShift, assignShift } from '../services/attendanceService';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';

const ShiftManagement = () => {
    const { user } = useAuth();
    const [shifts, setShifts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [editingShift, setEditingShift] = useState(null);
    const [formData, setFormData] = useState({
        name: '',
        startTime: '09:00',
        endTime: '18:00',
        breakDuration: 60,
        workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
        shiftType: 'Day',
        isActive: true
    });

    useEffect(() => {
        if (user?.role === 'HR' || user?.role === 'Admin') {
            fetchShifts();
        }
    }, [user]);

    const fetchShifts = async () => {
        try {
            const data = await getShifts();
            setShifts(data.shifts);
        } catch (error) {
            console.error('Error fetching shifts:', error);
            toast.error('Failed to load shifts');
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (editingShift) {
                await updateShift(editingShift._id, formData);
                toast.success('Shift updated successfully');
            } else {
                await createShift(formData);
                toast.success('Shift created successfully');
            }
            setShowModal(false);
            fetchShifts();
            resetForm();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to save shift');
        }
    };

    const handleDelete = async (id) => {
        if (window.confirm('Are you sure you want to delete this shift?')) {
            try {
                await deleteShift(id);
                toast.success('Shift deleted successfully');
                fetchShifts();
            } catch (error) {
                toast.error('Failed to delete shift');
            }
        }
    };

    const handleEdit = (shift) => {
        setEditingShift(shift);
        setFormData({
            name: shift.name,
            startTime: shift.startTime,
            endTime: shift.endTime,
            breakDuration: shift.breakDuration,
            workingDays: shift.workingDays,
            shiftType: shift.shiftType,
            isActive: shift.isActive
        });
        setShowModal(true);
    };

    const resetForm = () => {
        setEditingShift(null);
        setFormData({
            name: '',
            startTime: '09:00',
            endTime: '18:00',
            breakDuration: 60,
            workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
            shiftType: 'Day',
            isActive: true
        });
    };

    const handleDayToggle = (day) => {
        const updatedDays = formData.workingDays.includes(day)
            ? formData.workingDays.filter(d => d !== day)
            : [...formData.workingDays, day];
        setFormData({ ...formData, workingDays: updatedDays });
    };

    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

    return (
        <Container className="mt-4">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
            >
                <div className="d-flex justify-content-between align-items-center mb-4">
                    <h2>
                        <FaClock className="me-2" />
                        Shift Management
                    </h2>
                    <Button variant="primary" onClick={() => { resetForm(); setShowModal(true); }}>
                        <FaPlus className="me-2" />
                        Create New Shift
                    </Button>
                </div>

                <Card className="shadow-sm">
                    <Card.Body>
                        <div className="table-responsive">
                            <Table hover>
                                <thead>
                                    <tr>
                                        <th>Shift Name</th>
                                        <th>Timing</th>
                                        <th>Break</th>
                                        <th>Working Days</th>
                                        <th>Type</th>
                                        <th>Status</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {shifts.map((shift) => (
                                        <tr key={shift._id}>
                                            <td>{shift.name}</td>
                                            <td>{shift.startTime} - {shift.endTime}</td>
                                            <td>{shift.breakDuration} mins</td>
                                            <td>
                                                {shift.workingDays.map(day => (
                                                    <Badge key={day} bg="light" text="dark" className="me-1 border">
                                                        {day.substring(0, 3)}
                                                    </Badge>
                                                ))}
                                            </td>
                                            <td>
                                                <Badge bg={shift.shiftType === 'Night' ? 'dark' : 'info'}>
                                                    {shift.shiftType}
                                                </Badge>
                                            </td>
                                            <td>
                                                <Badge bg={shift.isActive ? 'success' : 'danger'}>
                                                    {shift.isActive ? 'Active' : 'Inactive'}
                                                </Badge>
                                            </td>
                                            <td>
                                                <Button
                                                    variant="outline-primary"
                                                    size="sm"
                                                    className="me-2"
                                                    onClick={() => handleEdit(shift)}
                                                >
                                                    <FaEdit />
                                                </Button>
                                                <Button
                                                    variant="outline-danger"
                                                    size="sm"
                                                    onClick={() => handleDelete(shift._id)}
                                                >
                                                    <FaTrash />
                                                </Button>
                                            </td>
                                        </tr>
                                    ))}
                                    {shifts.length === 0 && !loading && (
                                        <tr>
                                            <td colSpan="7" className="text-center py-4 text-muted">
                                                No shifts created yet.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </Table>
                        </div>
                    </Card.Body>
                </Card>

                {/* Create/Edit Modal */}
                <Modal show={showModal} onHide={() => setShowModal(false)} size="lg">
                    <Modal.Header closeButton>
                        <Modal.Title>{editingShift ? 'Edit Shift' : 'Create New Shift'}</Modal.Title>
                    </Modal.Header>
                    <Form onSubmit={handleSubmit}>
                        <Modal.Body>
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Shift Name</Form.Label>
                                        <Form.Control
                                            type="text"
                                            required
                                            value={formData.name}
                                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                            placeholder="e.g. Regular Day Shift"
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Shift Type</Form.Label>
                                        <Form.Select
                                            value={formData.shiftType}
                                            onChange={(e) => setFormData({ ...formData, shiftType: e.target.value })}
                                        >
                                            <option value="Day">Day</option>
                                            <option value="Night">Night</option>
                                            <option value="Rotational">Rotational</option>
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={4}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Start Time</Form.Label>
                                        <Form.Control
                                            type="time"
                                            required
                                            value={formData.startTime}
                                            onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={4}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>End Time</Form.Label>
                                        <Form.Control
                                            type="time"
                                            required
                                            value={formData.endTime}
                                            onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={4}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Break (Minutes)</Form.Label>
                                        <Form.Control
                                            type="number"
                                            required
                                            value={formData.breakDuration}
                                            onChange={(e) => setFormData({ ...formData, breakDuration: Number(e.target.value) })}
                                        />
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Form.Group className="mb-3">
                                <Form.Label>Working Days</Form.Label>
                                <div className="d-flex flex-wrap gap-2">
                                    {days.map(day => (
                                        <Button
                                            key={day}
                                            variant={formData.workingDays.includes(day) ? "primary" : "outline-secondary"}
                                            size="sm"
                                            onClick={() => handleDayToggle(day)}
                                        >
                                            {day}
                                        </Button>
                                    ))}
                                </div>
                            </Form.Group>

                            <Form.Check
                                type="switch"
                                label="Active"
                                checked={formData.isActive}
                                onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                            />
                        </Modal.Body>
                        <Modal.Footer>
                            <Button variant="secondary" onClick={() => setShowModal(false)}>
                                Cancel
                            </Button>
                            <Button variant="primary" type="submit">
                                {editingShift ? 'Update Shift' : 'Create Shift'}
                            </Button>
                        </Modal.Footer>
                    </Form>
                </Modal>
            </motion.div>
        </Container>
    );
};

export default ShiftManagement;

import React, { useState } from 'react';
import { Container, Card, Form, Button, Row, Col } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { FaBullhorn, FaPaperPlane, FaArrowLeft } from 'react-icons/fa';
import api from '../utils/api';
import { showToast } from '../components/Toast';

const CreateAnnouncement = () => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        title: '',
        content: '',
        type: 'General',
        priority: 'Medium',
        targetAudience: 'All'
    });

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        console.log('Submitting announcement form...', formData);
        setLoading(true);

        try {
            const payload = {
                title: formData.title,
                content: formData.content,
                priority: formData.priority,
                type: formData.type,
                targetRoles: ['All'],
                targetDepartments: ['All']
            };

            // Map targetAudience to specific backend fields
            if (formData.targetAudience !== 'All') {
                if (['Engineering', 'HR', 'Sales'].includes(formData.targetAudience)) {
                    payload.targetDepartments = [formData.targetAudience];
                    payload.targetRoles = []; // Clear 'All'
                } else if (formData.targetAudience === 'Management') {
                    payload.targetRoles = ['Admin', 'HR', 'SuperAdmin'];
                    payload.targetDepartments = []; // Clear 'All'
                }
            }

            console.log('Sending payload:', payload);
            const response = await api.post('/announcements', payload);
            console.log('Announcement created:', response.data);

            showToast('Announcement posted successfully!', 'success');
            navigate('/announcements');
        } catch (error) {
            console.error('Error posting announcement:', error);
            const errorMsg = error.response?.data?.message || error.message || 'Failed to post announcement';
            console.error('Validation errors:', error.response?.data?.errors);
            showToast(errorMsg, 'danger');
        } finally {
            setLoading(false);
        }
    };

    return (
        <Container className="py-4">
            <div className="d-flex align-items-center mb-4">
                <Button variant="link" onClick={() => navigate('/announcements')} className="text-decoration-none text-dark p-0 me-3">
                    <FaArrowLeft size={20} />
                </Button>
                <h2 className="mb-0 fw-bold">Create Announcement</h2>
            </div>

            <Row className="justify-content-center">
                <Col md={8} lg={6}>
                    <Card className="shadow-sm border-0">
                        <Card.Body className="p-4">
                            <Form onSubmit={handleSubmit}>
                                <div className="text-center mb-4">
                                    <div className="bg-primary bg-opacity-10 text-primary rounded-circle d-inline-flex align-items-center justify-content-center mb-3"
                                        style={{ width: '60px', height: '60px' }}>
                                        <FaBullhorn size={30} />
                                    </div>
                                    <p className="text-muted">Share updates with your organization</p>
                                </div>

                                <Form.Group className="mb-3">
                                    <Form.Label>Title *</Form.Label>
                                    <Form.Control
                                        type="text"
                                        name="title"
                                        placeholder="e.g., Office Holiday Notice"
                                        value={formData.title}
                                        onChange={handleChange}
                                        required
                                        autoFocus
                                    />
                                </Form.Group>

                                <Form.Group className="mb-3">
                                    <Form.Label>Type</Form.Label>
                                    <Form.Select
                                        name="type"
                                        value={formData.type}
                                        onChange={handleChange}
                                    >
                                        <option value="General">General</option>
                                        <option value="HR">HR</option>
                                        <option value="Event">Event</option>
                                        <option value="Holiday">Holiday</option>
                                        <option value="Urgent">Urgent</option>
                                        <option value="Maintenance">Maintenance</option>
                                    </Form.Select>
                                </Form.Group>

                                <Row>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Priority</Form.Label>
                                            <Form.Select
                                                name="priority"
                                                value={formData.priority}
                                                onChange={handleChange}
                                            >
                                                <option value="Low">Low</option>
                                                <option value="Medium">Medium</option>
                                                <option value="High">High</option>
                                                <option value="Urgent">Urgent</option>
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Target Audience</Form.Label>
                                            <Form.Select
                                                name="targetAudience"
                                                value={formData.targetAudience}
                                                onChange={handleChange}
                                            >
                                                <option value="All">All Employees</option>
                                                <option value="Engineering">Engineering</option>
                                                <option value="HR">HR</option>
                                                <option value="Sales">Sales</option>
                                                <option value="Management">Management</option>
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                </Row>

                                <Form.Group className="mb-4">
                                    <Form.Label>Content *</Form.Label>
                                    <Form.Control
                                        as="textarea"
                                        rows={5}
                                        name="content"
                                        placeholder="Write your announcement details here..."
                                        value={formData.content}
                                        onChange={handleChange}
                                        required
                                    />
                                </Form.Group>

                                <div className="d-grid">
                                    <Button type="submit" variant="primary" disabled={loading} size="lg">
                                        {loading ? (
                                            <>Posting...</>
                                        ) : (
                                            <>
                                                <FaPaperPlane className="me-2" /> Post Announcement
                                            </>
                                        )}
                                    </Button>
                                </div>
                            </Form>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>
        </Container>
    );
};

export default CreateAnnouncement;

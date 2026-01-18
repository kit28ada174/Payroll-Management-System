import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Badge, Spinner, Button, Form, InputGroup } from 'react-bootstrap';
import { FaBullhorn, FaCalendarAlt, FaSearch, FaFilter } from 'react-icons/fa';
import { motion } from 'framer-motion';
import api from '../utils/api';
import { showToast } from '../components/Toast';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';

const AnnouncementBoard = () => {
    const { user } = useAuth();
    const [announcements, setAnnouncements] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterType, setFilterType] = useState('All');

    useEffect(() => {
        fetchAnnouncements();
    }, []);

    const fetchAnnouncements = async () => {
        try {
            setLoading(true);
            const response = await api.get('/announcements');
            setAnnouncements(response.data.announcements || []);
        } catch (error) {
            console.error('Error fetching announcements:', error);
            showToast('Failed to load announcements', 'danger');
        } finally {
            setLoading(false);
        }
    };

    const getPriorityColor = (priority) => {
        switch (priority) {
            case 'Urgent': return 'danger';
            case 'High': return 'warning';
            case 'Medium': return 'info';
            case 'Low': return 'success';
            default: return 'primary';
        }
    };

    const getTypeIcon = (type) => {
        // You can add more icons based on type
        return <FaBullhorn className="me-2" />;
    };

    const filteredAnnouncements = announcements.filter(item => {
        const matchesSearch = item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
            item.content.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesFilter = filterType === 'All' || item.type === filterType;
        return matchesSearch && matchesFilter;
    });

    const containerVariants = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: {
                staggerChildren: 0.1
            }
        }
    };

    const itemVariants = {
        hidden: { y: 20, opacity: 0 },
        visible: {
            y: 0,
            opacity: 1
        }
    };

    return (
        <Container fluid className="p-4">
            <div className="d-flex justify-content-between align-items-center mb-4">
                <h2 className="fw-bold text-primary">
                    <FaBullhorn className="me-3" />
                    Announcements
                </h2>
                {['Admin', 'HR', 'SuperAdmin'].includes(user?.role) && (
                    <Link to="/announcements/create" className="btn btn-primary">
                        + Post Announcement
                    </Link>
                )}
            </div>

            <Card className="shadow-sm mb-4 border-0">
                <Card.Body>
                    <Row className="g-3">
                        <Col md={6}>
                            <InputGroup>
                                <InputGroup.Text className="bg-white border-end-0">
                                    <FaSearch className="text-muted" />
                                </InputGroup.Text>
                                <Form.Control
                                    placeholder="Search announcements..."
                                    className="border-start-0"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </InputGroup>
                        </Col>
                        <Col md={3}>
                            <InputGroup>
                                <InputGroup.Text className="bg-white border-end-0">
                                    <FaFilter className="text-muted" />
                                </InputGroup.Text>
                                <Form.Select
                                    className="border-start-0"
                                    value={filterType}
                                    onChange={(e) => setFilterType(e.target.value)}
                                >
                                    <option value="All">All Types</option>
                                    <option value="General">General</option>
                                    <option value="HR">HR</option>
                                    <option value="Event">Event</option>
                                    <option value="Holiday">Holiday</option>
                                    <option value="Urgent">Urgent</option>
                                </Form.Select>
                            </InputGroup>
                        </Col>
                        <Col md={3} className="text-end text-muted align-self-center">
                            Showing {filteredAnnouncements.length} announcements
                        </Col>
                    </Row>
                </Card.Body>
            </Card>

            {loading ? (
                <div className="text-center py-5">
                    <Spinner animation="border" variant="primary" />
                    <p className="mt-2 text-muted">Loading updates...</p>
                </div>
            ) : filteredAnnouncements.length > 0 ? (
                <motion.div
                    variants={containerVariants}
                    initial="hidden"
                    animate="visible"
                >
                    <Row>
                        {filteredAnnouncements.map((announcement) => (
                            <Col md={6} lg={4} key={announcement._id} className="mb-4">
                                <motion.div variants={itemVariants}>
                                    <Card className="h-100 shadow-sm border-0 hover-shadow transition-all">
                                        <Card.Header className="bg-white border-bottom-0 pt-3 pb-0 d-flex justify-content-between align-items-start">
                                            <Badge bg={getPriorityColor(announcement.priority)} pill>
                                                {announcement.priority}
                                            </Badge>
                                            <small className="text-muted">
                                                <FaCalendarAlt className="me-1" />
                                                {new Date(announcement.createdAt).toLocaleDateString()}
                                            </small>
                                        </Card.Header>
                                        <Card.Body>
                                            <Card.Title className="fw-bold mb-3 text-dark">
                                                {getTypeIcon(announcement.type)}
                                                {announcement.title}
                                            </Card.Title>
                                            <Card.Text className="text-muted">
                                                {announcement.content.length > 150
                                                    ? `${announcement.content.substring(0, 150)}...`
                                                    : announcement.content}
                                            </Card.Text>
                                        </Card.Body>
                                        <Card.Footer className="bg-white border-top-0 pb-3">
                                            <div className="d-flex justify-content-between align-items-center">
                                                <small className="text-muted">
                                                    Posted by: {announcement.postedBy?.name || announcement.author?.email || 'Admin'}
                                                </small>
                                                <Button variant="outline-primary" size="sm">
                                                    Read More
                                                </Button>
                                            </div>
                                        </Card.Footer>
                                    </Card>
                                </motion.div>
                            </Col>
                        ))}
                    </Row>
                </motion.div>
            ) : (
                <div className="text-center py-5">
                    <div className="mb-3 text-muted" style={{ fontSize: '3rem' }}>📭</div>
                    <h5>No announcements found</h5>
                    <p className="text-muted">Check back later for updates.</p>
                </div>
            )}
        </Container>
    );
};

export default AnnouncementBoard;

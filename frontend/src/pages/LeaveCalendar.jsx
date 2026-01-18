import { useState, useEffect } from 'react';
import { Container, Card, Badge, Row, Col, Form } from 'react-bootstrap';
import { Calendar, momentLocalizer } from 'react-big-calendar';
import moment from 'moment';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import { FaCalendarAlt } from 'react-icons/fa';
import { getLeaveCalendar } from '../services/leaveService';
import { toast } from 'react-toastify';

const localizer = momentLocalizer(moment);

const LeaveCalendar = () => {
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

    useEffect(() => {
        fetchLeaveCalendar();
    }, [selectedMonth, selectedYear]);

    const fetchLeaveCalendar = async () => {
        try {
            const data = await getLeaveCalendar(selectedMonth, selectedYear);

            // Transform leaves to calendar events
            const calendarEvents = data.leaves.map(leave => ({
                id: leave._id,
                title: `${leave.employee?.firstName} ${leave.employee?.lastName} - ${leave.leaveType}`,
                start: new Date(leave.startDate),
                end: new Date(leave.endDate),
                resource: leave,
                status: leave.status
            }));

            setEvents(calendarEvents);
        } catch (error) {
            console.error('Error fetching leave calendar:', error);
            toast.error('Failed to load leave calendar');
        } finally {
            setLoading(false);
        }
    };

    const eventStyleGetter = (event) => {
        let backgroundColor = '#3174ad';

        switch (event.status) {
            case 'Approved':
                backgroundColor = '#28a745';
                break;
            case 'Pending':
                backgroundColor = '#ffc107';
                break;
            case 'Rejected':
                backgroundColor = '#dc3545';
                break;
            default:
                backgroundColor = '#6c757d';
        }

        return {
            style: {
                backgroundColor,
                borderRadius: '5px',
                opacity: 0.8,
                color: 'white',
                border: '0px',
                display: 'block'
            }
        };
    };

    return (
        <Container className="mt-4">
            <h2 className="mb-4">
                <FaCalendarAlt className="me-2" />
                Team Leave Calendar
            </h2>

            <Card className="shadow-sm mb-3">
                <Card.Body>
                    <Row className="align-items-center">
                        <Col md={6}>
                            <div className="d-flex gap-3">
                                <div>
                                    <Badge bg="success" className="me-2">■</Badge>
                                    <small>Approved</small>
                                </div>
                                <div>
                                    <Badge bg="warning" className="me-2">■</Badge>
                                    <small>Pending</small>
                                </div>
                                <div>
                                    <Badge bg="danger" className="me-2">■</Badge>
                                    <small>Rejected</small>
                                </div>
                            </div>
                        </Col>
                        <Col md={6}>
                            <Row>
                                <Col md={6}>
                                    <Form.Select
                                        size="sm"
                                        value={selectedMonth}
                                        onChange={(e) => setSelectedMonth(Number(e.target.value))}
                                    >
                                        {moment.months().map((month, index) => (
                                            <option key={index} value={index + 1}>{month}</option>
                                        ))}
                                    </Form.Select>
                                </Col>
                                <Col md={6}>
                                    <Form.Select
                                        size="sm"
                                        value={selectedYear}
                                        onChange={(e) => setSelectedYear(Number(e.target.value))}
                                    >
                                        {[2023, 2024, 2025, 2026].map(year => (
                                            <option key={year} value={year}>{year}</option>
                                        ))}
                                    </Form.Select>
                                </Col>
                            </Row>
                        </Col>
                    </Row>
                </Card.Body>
            </Card>

            <Card className="shadow-sm">
                <Card.Body style={{ height: '600px' }}>
                    {loading ? (
                        <div className="text-center py-5">
                            <div className="spinner-border text-primary" role="status">
                                <span className="visually-hidden">Loading...</span>
                            </div>
                        </div>
                    ) : (
                        <Calendar
                            localizer={localizer}
                            events={events}
                            startAccessor="start"
                            endAccessor="end"
                            style={{ height: '100%' }}
                            eventPropGetter={eventStyleGetter}
                            views={['month', 'week', 'day']}
                            defaultView="month"
                            popup
                            tooltipAccessor={(event) => event.title}
                        />
                    )}
                </Card.Body>
            </Card>
        </Container>
    );
};

export default LeaveCalendar;

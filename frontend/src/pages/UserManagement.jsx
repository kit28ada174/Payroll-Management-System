import { useState, useEffect } from 'react';
import { Container, Card, Table, Form, Button, Badge, Modal, Alert } from 'react-bootstrap';
import { FaUsers, FaTrash, FaEdit, FaKey } from 'react-icons/fa';
import { getAllUsers, updateUserRole, deleteUser, updateUser } from '../services/userService';
import { toast } from 'react-toastify';

const UserManagement = () => {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');

    const [error, setError] = useState(null);

    // Edit Modal State
    const [showEditModal, setShowEditModal] = useState(false);
    const [editingUser, setEditingUser] = useState(null);
    const [editFormData, setEditFormData] = useState({ email: '', password: '' });

    useEffect(() => {
        fetchUsers();
    }, []);

    const fetchUsers = async () => {
        try {
            setError(null);
            const data = await getAllUsers();
            setUsers(data);
        } catch (error) {
            console.error('Error fetching users:', error);
            // Display the actual error message from the service
            const errorMessage = typeof error === 'string' ? error : (error.message || 'Failed to load users');
            setError(`Error: ${errorMessage}. Please check console for details.`);
            toast.error(errorMessage);
        } finally {
            setLoading(false);
        }
    };

    const handleRoleChange = async (id, newRole) => {
        if (window.confirm(`Are you sure you want to change this user's role to ${newRole}?`)) {
            try {
                await updateUserRole(id, newRole);
                fetchUsers();
            } catch (error) {
                console.error(error);
            }
        }
    };

    const handleDelete = async (id) => {
        if (window.confirm('Are you sure you want to delete this user? This cannot be undone.')) {
            try {
                await deleteUser(id);
                fetchUsers();
            } catch (error) {
                console.error(error);
            }
        }
    };

    const openEditModal = (user) => {
        setEditingUser(user);
        setEditFormData({ email: user.email, password: '' });
        setShowEditModal(true);
    };

    const handleEditSubmit = async (e) => {
        e.preventDefault();
        try {
            const dataToUpdate = { email: editFormData.email };
            if (editFormData.password) {
                dataToUpdate.password = editFormData.password;
            }

            await updateUser(editingUser._id, dataToUpdate);
            setShowEditModal(false);
            fetchUsers();
            // Toast handled in service
        } catch (error) {
            console.error(error);
        }
    };

    const filteredUsers = users.filter(user => {
        if (!user) return false;
        const email = user.email ? user.email.toLowerCase() : '';
        const role = user.role ? user.role.toLowerCase() : '';
        const search = searchTerm.toLowerCase();
        return email.includes(search) || role.includes(search);
    });

    const getRoleBadge = (role) => {
        switch (role) {
            case 'SuperAdmin': return 'danger';
            case 'Admin': return 'warning';
            case 'HR': return 'info';
            default: return 'primary';
        }
    };

    return (
        <Container className="mt-4">
            <div className="d-flex justify-content-between align-items-center mb-4">
                <h2>
                    <FaUsers className="me-2" /> User Management
                    <Badge bg="secondary" className="ms-2 fs-6">Loaded: {users.length}</Badge>
                </h2>
                <Form.Control
                    type="text"
                    placeholder="Search users..."
                    style={{ width: '250px' }}
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>

            {error && <Alert variant="danger" onClose={() => setError(null)} dismissible>{error}</Alert>}

            <Card className="shadow-sm">
                <Card.Body>
                    {loading ? (
                        <div className="text-center py-5">
                            <div className="spinner-border text-primary" role="status">
                                <span className="visually-hidden">Loading...</span>
                            </div>
                        </div>
                    ) : (
                        <Table responsive hover>
                            <thead className="bg-light">
                                <tr>
                                    <th>Email</th>
                                    <th>Role</th>
                                    <th>Employee Profile</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredUsers.map(user => (
                                    <tr key={user._id}>
                                        <td>{user.email}</td>
                                        <td>
                                            <Badge bg={getRoleBadge(user.role)}>{user.role}</Badge>
                                        </td>
                                        <td>
                                            {user.employeeDetails ? (
                                                <span>
                                                    {user.employeeDetails.firstName} {user.employeeDetails.lastName}
                                                    <br />
                                                    <small className="text-muted">{user.employeeDetails.designation}</small>
                                                </span>
                                            ) : (
                                                <small className="text-muted">No Profile</small>
                                            )}
                                        </td>
                                        <td>
                                            <div className="d-flex gap-2 align-items-center">
                                                <Form.Select
                                                    size="sm"
                                                    style={{ width: '120px' }}
                                                    value={user.role}
                                                    onChange={(e) => handleRoleChange(user._id, e.target.value)}
                                                    disabled={user.role === 'SuperAdmin'}
                                                >
                                                    <option value="Employee">Employee</option>
                                                    <option value="HR">HR</option>
                                                    <option value="Admin">Admin</option>
                                                    <option value="SuperAdmin">SuperAdmin</option>
                                                </Form.Select>

                                                <Button
                                                    variant="outline-primary"
                                                    size="sm"
                                                    onClick={() => openEditModal(user)}
                                                >
                                                    <FaEdit />
                                                </Button>

                                                <Button
                                                    variant="outline-danger"
                                                    size="sm"
                                                    disabled={user.role === 'SuperAdmin'}
                                                    onClick={() => handleDelete(user._id)}
                                                >
                                                    <FaTrash />
                                                </Button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </Table>
                    )}
                </Card.Body>
            </Card>

            {/* Edit User Modal */}
            <Modal show={showEditModal} onHide={() => setShowEditModal(false)}>
                <Modal.Header closeButton>
                    <Modal.Title>Edit User</Modal.Title>
                </Modal.Header>
                <Form onSubmit={handleEditSubmit}>
                    <Modal.Body>
                        <Form.Group className="mb-3">
                            <Form.Label>Email Address</Form.Label>
                            <Form.Control
                                type="email"
                                value={editFormData.email}
                                onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
                                required
                            />
                        </Form.Group>
                        <Form.Group className="mb-3">
                            <Form.Label>New Password <small className="text-muted">(Leave blank to keep current)</small></Form.Label>
                            <Form.Control
                                type="password"
                                placeholder="Enter new password"
                                value={editFormData.password}
                                onChange={(e) => setEditFormData({ ...editFormData, password: e.target.value })}
                                minLength={6}
                            />
                        </Form.Group>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowEditModal(false)}>
                            Cancel
                        </Button>
                        <Button variant="primary" type="submit">
                            Save Changes
                        </Button>
                    </Modal.Footer>
                </Form>
            </Modal>
        </Container>
    );
};

export default UserManagement;

import { useState, useEffect } from 'react';
import { Card, Table, Button, Form, Modal, Row, Col } from 'react-bootstrap';
import { FaPlus, FaTrash, FaEdit } from 'react-icons/fa';
import { getMyProfile, addDependent, removeDependent, updateNominees } from '../services/profileService';
import { toast } from 'react-toastify';

const DependentNomineeManager = () => {
    const [profile, setProfile] = useState(null);
    const [showDependentModal, setShowDependentModal] = useState(false);
    const [showNomineeModal, setShowNomineeModal] = useState(false);
    const [dependentData, setDependentData] = useState({
        name: '',
        relationship: 'Spouse',
        dateOfBirth: '',
        gender: 'Male'
    });
    const [nominees, setNominees] = useState([]);

    useEffect(() => {
        fetchProfile();
    }, []);

    const fetchProfile = async () => {
        try {
            const data = await getMyProfile();
            setProfile(data.employee);
            setNominees(data.employee.nominees || []);
        } catch (error) {
            console.error('Error fetching profile:', error);
        }
    };

    const handleAddDependent = async (e) => {
        e.preventDefault();
        try {
            await addDependent(dependentData);
            toast.success('Dependent added successfully!');
            setShowDependentModal(false);
            setDependentData({ name: '', relationship: 'Spouse', dateOfBirth: '', gender: 'Male' });
            fetchProfile();
        } catch (error) {
            toast.error('Failed to add dependent');
        }
    };

    const handleRemoveDependent = async (id) => {
        if (window.confirm('Are you sure you want to remove this dependent?')) {
            try {
                await removeDependent(id);
                toast.success('Dependent removed');
                fetchProfile();
            } catch (error) {
                toast.error('Failed to remove dependent');
            }
        }
    };

    const handleUpdateNominees = async (e) => {
        e.preventDefault();

        const total = nominees.reduce((sum, n) => sum + Number(n.percentage), 0);
        if (total !== 100) {
            toast.error('Total percentage must equal 100%');
            return;
        }

        try {
            await updateNominees(nominees);
            toast.success('Nominees updated successfully!');
            setShowNomineeModal(false);
            fetchProfile();
        } catch (error) {
            toast.error('Failed to update nominees');
        }
    };

    const addNominee = () => {
        setNominees([...nominees, { name: '', relationship: '', percentage: 0, contactNumber: '', address: '' }]);
    };

    const updateNominee = (index, field, value) => {
        const updated = [...nominees];
        updated[index][field] = value;
        setNominees(updated);
    };

    const removeNominee = (index) => {
        setNominees(nominees.filter((_, i) => i !== index));
    };

    return (
        <>
            <Row>
                <Col md={6}>
                    <Card className="shadow-sm mb-4">
                        <Card.Header className="d-flex justify-content-between align-items-center">
                            <h5 className="mb-0">Dependents</h5>
                            <Button size="sm" variant="primary" onClick={() => setShowDependentModal(true)}>
                                <FaPlus className="me-1" /> Add
                            </Button>
                        </Card.Header>
                        <Card.Body>
                            {profile?.dependents?.length === 0 ? (
                                <p className="text-muted text-center py-3">No dependents added</p>
                            ) : (
                                <Table responsive hover size="sm">
                                    <thead>
                                        <tr>
                                            <th>Name</th>
                                            <th>Relationship</th>
                                            <th>DOB</th>
                                            <th>Action</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {profile?.dependents?.map((dep) => (
                                            <tr key={dep._id}>
                                                <td>{dep.name}</td>
                                                <td>{dep.relationship}</td>
                                                <td>{dep.dateOfBirth ? new Date(dep.dateOfBirth).toLocaleDateString() : '-'}</td>
                                                <td>
                                                    <Button
                                                        size="sm"
                                                        variant="outline-danger"
                                                        onClick={() => handleRemoveDependent(dep._id)}
                                                    >
                                                        <FaTrash />
                                                    </Button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </Table>
                            )}
                        </Card.Body>
                    </Card>
                </Col>

                <Col md={6}>
                    <Card className="shadow-sm mb-4">
                        <Card.Header className="d-flex justify-content-between align-items-center">
                            <h5 className="mb-0">Nominees</h5>
                            <Button size="sm" variant="primary" onClick={() => setShowNomineeModal(true)}>
                                <FaEdit className="me-1" /> Edit
                            </Button>
                        </Card.Header>
                        <Card.Body>
                            {profile?.nominees?.length === 0 ? (
                                <p className="text-muted text-center py-3">No nominees added</p>
                            ) : (
                                <Table responsive hover size="sm">
                                    <thead>
                                        <tr>
                                            <th>Name</th>
                                            <th>Relationship</th>
                                            <th>Share %</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {profile?.nominees?.map((nom, idx) => (
                                            <tr key={idx}>
                                                <td>{nom.name}</td>
                                                <td>{nom.relationship}</td>
                                                <td>{nom.percentage}%</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </Table>
                            )}
                        </Card.Body>
                    </Card>
                </Col>
            </Row>

            {/* Add Dependent Modal */}
            <Modal show={showDependentModal} onHide={() => setShowDependentModal(false)}>
                <Modal.Header closeButton>
                    <Modal.Title>Add Dependent</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <Form onSubmit={handleAddDependent}>
                        <Form.Group className="mb-3">
                            <Form.Label>Name *</Form.Label>
                            <Form.Control
                                type="text"
                                value={dependentData.name}
                                onChange={(e) => setDependentData({ ...dependentData, name: e.target.value })}
                                required
                            />
                        </Form.Group>

                        <Form.Group className="mb-3">
                            <Form.Label>Relationship *</Form.Label>
                            <Form.Select
                                value={dependentData.relationship}
                                onChange={(e) => setDependentData({ ...dependentData, relationship: e.target.value })}
                                required
                            >
                                <option value="Spouse">Spouse</option>
                                <option value="Child">Child</option>
                                <option value="Parent">Parent</option>
                                <option value="Sibling">Sibling</option>
                                <option value="Other">Other</option>
                            </Form.Select>
                        </Form.Group>

                        <Form.Group className="mb-3">
                            <Form.Label>Date of Birth</Form.Label>
                            <Form.Control
                                type="date"
                                value={dependentData.dateOfBirth}
                                onChange={(e) => setDependentData({ ...dependentData, dateOfBirth: e.target.value })}
                            />
                        </Form.Group>

                        <Form.Group className="mb-3">
                            <Form.Label>Gender</Form.Label>
                            <Form.Select
                                value={dependentData.gender}
                                onChange={(e) => setDependentData({ ...dependentData, gender: e.target.value })}
                            >
                                <option value="Male">Male</option>
                                <option value="Female">Female</option>
                                <option value="Other">Other</option>
                            </Form.Select>
                        </Form.Group>

                        <div className="d-flex gap-2">
                            <Button type="submit" variant="primary">Add Dependent</Button>
                            <Button variant="secondary" onClick={() => setShowDependentModal(false)}>Cancel</Button>
                        </div>
                    </Form>
                </Modal.Body>
            </Modal>

            {/* Edit Nominees Modal */}
            <Modal show={showNomineeModal} onHide={() => setShowNomineeModal(false)} size="lg">
                <Modal.Header closeButton>
                    <Modal.Title>Manage Nominees</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <Form onSubmit={handleUpdateNominees}>
                        {nominees.map((nominee, index) => (
                            <Card key={index} className="mb-3">
                                <Card.Body>
                                    <Row>
                                        <Col md={6}>
                                            <Form.Group className="mb-2">
                                                <Form.Label>Name *</Form.Label>
                                                <Form.Control
                                                    type="text"
                                                    value={nominee.name}
                                                    onChange={(e) => updateNominee(index, 'name', e.target.value)}
                                                    required
                                                />
                                            </Form.Group>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Group className="mb-2">
                                                <Form.Label>Relationship *</Form.Label>
                                                <Form.Control
                                                    type="text"
                                                    value={nominee.relationship}
                                                    onChange={(e) => updateNominee(index, 'relationship', e.target.value)}
                                                    required
                                                />
                                            </Form.Group>
                                        </Col>
                                        <Col md={4}>
                                            <Form.Group className="mb-2">
                                                <Form.Label>Percentage *</Form.Label>
                                                <Form.Control
                                                    type="number"
                                                    min="0"
                                                    max="100"
                                                    value={nominee.percentage}
                                                    onChange={(e) => updateNominee(index, 'percentage', e.target.value)}
                                                    required
                                                />
                                            </Form.Group>
                                        </Col>
                                        <Col md={8}>
                                            <Form.Group className="mb-2">
                                                <Form.Label>Contact Number</Form.Label>
                                                <Form.Control
                                                    type="tel"
                                                    value={nominee.contactNumber}
                                                    onChange={(e) => updateNominee(index, 'contactNumber', e.target.value)}
                                                />
                                            </Form.Group>
                                        </Col>
                                    </Row>
                                    <Button size="sm" variant="outline-danger" onClick={() => removeNominee(index)}>
                                        Remove
                                    </Button>
                                </Card.Body>
                            </Card>
                        ))}

                        <Button variant="outline-primary" className="mb-3" onClick={addNominee}>
                            <FaPlus className="me-2" /> Add Nominee
                        </Button>

                        <div className="d-flex gap-2">
                            <Button type="submit" variant="primary">Save Nominees</Button>
                            <Button variant="secondary" onClick={() => setShowNomineeModal(false)}>Cancel</Button>
                        </div>
                    </Form>
                </Modal.Body>
            </Modal>
        </>
    );
};

export default DependentNomineeManager;

import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Form, Button, Tab, Tabs, Alert } from 'react-bootstrap';
import { FaUser, FaLock, FaUniversity, FaSave, FaBuilding, FaMoneyBillWave, FaBalanceScale, FaCalendarCheck } from 'react-icons/fa';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { showToast } from '../components/Toast';
import SkeletonLoader from '../components/SkeletonLoader';

const Profile = () => {
    const { user } = useAuth();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [employee, setEmployee] = useState(null);

    const [personalInfo, setPersonalInfo] = useState({
        firstName: '',
        lastName: '',
        phone: '',
        dateOfBirth: '',
        gender: 'Male',
        street: '',
        city: '',
        state: '',
        zipCode: '',
        emergencyContact: ''
    });

    const [employmentInfo, setEmploymentInfo] = useState({
        department: '',
        designation: '',
        employmentType: 'Full-Time',
        workLocation: 'Office',
        joiningDate: '',
        status: 'Active'
    });

    const [financialInfo, setFinancialInfo] = useState({
        basicSalary: 0,
        hra: 0,
        bonusIncentive: 0,
        payFrequency: 'Monthly',
        overtimeEligible: 'No',
        panNumber: '',
        aadhaarNumber: '',
        pfAccountNumber: '',
        esiNumber: '',
        taxRegime: 'New',
        accountNumber: '',
        bankName: '',
        ifscCode: '',
        accountHolderName: '',
        paymentMethod: 'Bank Transfer'
    });

    const [passwordData, setPasswordData] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
    });

    useEffect(() => {
        if (user?.employee?._id) {
            fetchEmployeeData();
        } else if (user) {
            setLoading(false);
        }
    }, [user]);

    const fetchEmployeeData = async () => {
        try {
            setLoading(true);
            const response = await api.get(`/employees/${user.employee._id}`);
            const emp = response.data;
            setEmployee(emp);

            setPersonalInfo({
                firstName: emp.firstName,
                lastName: emp.lastName,
                phone: emp.phone,
                dateOfBirth: emp.dateOfBirth?.split('T')[0] || '',
                gender: emp.gender,
                street: emp.address?.street || '',
                city: emp.address?.city || '',
                state: emp.address?.state || '',
                zipCode: emp.address?.zipCode || '',
                emergencyContact: emp.emergencyContact?.phone || ''
            });

            setEmploymentInfo({
                department: emp.department,
                designation: emp.designation,
                employmentType: emp.employmentType || 'Full-Time',
                workLocation: emp.workLocation || 'Office',
                joiningDate: emp.joiningDate?.split('T')[0] || '',
                status: emp.status
            });

            setFinancialInfo({
                basicSalary: emp.basicSalary || 0,
                hra: emp.hra || 0,
                bonusIncentive: emp.bonusIncentive || 0,
                payFrequency: emp.payFrequency || 'Monthly',
                overtimeEligible: emp.overtimeEligible ? 'Yes' : 'No',
                panNumber: emp.panNumber || '',
                aadhaarNumber: emp.aadhaarNumber || '',
                pfAccountNumber: emp.pfAccountNumber || '',
                esiNumber: emp.esiNumber || '',
                taxRegime: emp.taxRegime || 'New',
                accountNumber: emp.bankDetails?.accountNumber || '',
                bankName: emp.bankDetails?.bankName || '',
                ifscCode: emp.bankDetails?.ifscCode || '',
                accountHolderName: emp.bankDetails?.accountHolderName || '',
                paymentMethod: emp.bankDetails?.paymentMethod || 'Bank Transfer'
            });
        } catch (error) {
            showToast('Error fetching profile data', 'danger');
        } finally {
            setLoading(false);
        }
    };

    const handlePersonalInfoChange = (e) => {
        setPersonalInfo({ ...personalInfo, [e.target.name]: e.target.value });
    };

    const handleEmploymentInfoChange = (e) => {
        setEmploymentInfo({ ...employmentInfo, [e.target.name]: e.target.value });
    };

    const handleFinancialInfoChange = (e) => {
        setFinancialInfo({ ...financialInfo, [e.target.name]: e.target.value });
    };

    const handlePasswordChange = (e) => {
        setPasswordData({ ...passwordData, [e.target.name]: e.target.value });
    };

    const handleUpdatePersonalInfo = async (e) => {
        e.preventDefault();
        try {
            setSaving(true);
            await api.put(`/employees/${user.employee._id}`, {
                ...personalInfo,
                emergencyContact: { phone: personalInfo.emergencyContact },
                address: {
                    street: personalInfo.street,
                    city: personalInfo.city,
                    state: personalInfo.state,
                    zipCode: personalInfo.zipCode
                }
            });
            showToast('Personal information updated successfully', 'success');
            fetchEmployeeData();
        } catch (error) {
            showToast(error.response?.data?.message || 'Update failed', 'danger');
        } finally {
            setSaving(false);
        }
    };

    const handleUpdateFinancialInfo = async (e) => {
        e.preventDefault();
        try {
            setSaving(true);
            await api.put(`/employees/${user.employee._id}`, {
                panNumber: financialInfo.panNumber,
                aadhaarNumber: financialInfo.aadhaarNumber,
                bankDetails: {
                    accountNumber: financialInfo.accountNumber,
                    bankName: financialInfo.bankName,
                    ifscCode: financialInfo.ifscCode,
                    accountHolderName: financialInfo.accountHolderName,
                    paymentMethod: financialInfo.paymentMethod
                }
            });
            showToast('Financial & compliance details updated', 'success');
            fetchEmployeeData();
        } catch (error) {
            showToast(error.response?.data?.message || 'Update failed', 'danger');
        } finally {
            setSaving(false);
        }
    };


    const handleChangePassword = async (e) => {
        e.preventDefault();

        if (passwordData.newPassword !== passwordData.confirmPassword) {
            showToast('New passwords do not match', 'danger');
            return;
        }

        if (passwordData.newPassword.length < 6) {
            showToast('Password must be at least 6 characters', 'danger');
            return;
        }

        try {
            setSaving(true);
            await api.put('/auth/change-password', {
                currentPassword: passwordData.currentPassword,
                newPassword: passwordData.newPassword
            });
            showToast('Password changed successfully', 'success');
            setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
        } catch (error) {
            showToast(error.response?.data?.message || 'Password change failed', 'danger');
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <Container fluid className="p-4">
                <SkeletonLoader type="card" rows={4} />
            </Container>
        );
    }

    if (!user?.employee?._id) {
        return (
            <Container fluid className="p-4">
                <h2 className="mb-4 fw-bold">My Profile</h2>
                <Alert variant="info" className="shadow-sm border-0">
                    <h5 className="alert-heading"><FaUser className="me-2" />System Account</h5>
                    <p>
                        You are logged in as a <strong>{user?.role}</strong>. This is a system account and is not linked to an Employee Profile.
                    </p>
                    <hr />
                    <p className="mb-0">
                        You can manage your account security settings below, but Personal and Financial details are only available for registered Employees.
                    </p>
                </Alert>

                <Card className="border-0 shadow-sm uiverse-card mt-4">
                    <Card.Body className="p-4">
                        <h5 className="card-title mb-4"><FaLock className="me-2" />Security Settings</h5>
                        <Form onSubmit={handleChangePassword}>
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label className="fw-semibold">Current Password *</Form.Label>
                                        <Form.Control type="password" name="currentPassword" value={passwordData.currentPassword} onChange={handlePasswordChange} required />
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label className="fw-semibold">New Password *</Form.Label>
                                        <Form.Control type="password" name="newPassword" value={passwordData.newPassword} onChange={handlePasswordChange} required />
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label className="fw-semibold">Confirm New Password *</Form.Label>
                                        <Form.Control type="password" name="confirmPassword" value={passwordData.confirmPassword} onChange={handlePasswordChange} required />
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Button type="submit" className="mt-3 btn-gradient-danger rounded-pill px-4" disabled={saving}>
                                <FaLock className="me-2" />
                                {saving ? 'Changing...' : 'Change Password'}
                            </Button>
                        </Form>
                    </Card.Body>
                </Card>
            </Container>
        );
    }

    return (
        <Container fluid className="p-4">
            <h2 className="mb-4 fw-bold">My Profile</h2>

            {/* Profile Header */}
            <Card className="mb-4">
                <Card.Body>
                    <Row className="align-items-center">
                        <Col md={2} className="text-center">
                            <div className="bg-primary text-white rounded-circle d-inline-flex align-items-center justify-content-center"
                                style={{ width: '100px', height: '100px', fontSize: '2.5rem' }}>
                                {employee?.firstName?.charAt(0)}{employee?.lastName?.charAt(0)}
                            </div>
                        </Col>
                        <Col md={10}>
                            <h3>{employee?.firstName} {employee?.lastName}</h3>
                            <p className="text-muted mb-1">
                                <strong>Employee ID:</strong> {employee?.employeeId}
                            </p>
                            <p className="text-muted mb-1">
                                <strong>Email:</strong> {employee?.email}
                            </p>
                            <p className="text-muted mb-1">
                                <strong>Department:</strong> {employee?.department} | <strong>Designation:</strong> {employee?.designation}
                            </p>
                            <p className="text-muted mb-0">
                                <strong>Status:</strong> <span className="badge bg-success">{employee?.status}</span>
                            </p>
                        </Col>
                    </Row>
                </Card.Body>
            </Card>

            {/* Tabs */}
            <Tabs defaultActiveKey="personal" className="mb-3 custom-tabs">
                {/* Personal Information Tab */}
                <Tab eventKey="personal" title={<><FaUser className="me-2" />Personal</>}>
                    <Card className="border-0 shadow-sm uiverse-card">
                        <Card.Body className="p-4">
                            <Form onSubmit={handleUpdatePersonalInfo}>
                                <Row>
                                    <Col md={4}>
                                        <Form.Group className="mb-3">
                                            <Form.Label className="fw-semibold">First Name *</Form.Label>
                                            <Form.Control name="firstName" value={personalInfo.firstName} onChange={handlePersonalInfoChange} required />
                                        </Form.Group>
                                    </Col>
                                    <Col md={4}>
                                        <Form.Group className="mb-3">
                                            <Form.Label className="fw-semibold">Last Name *</Form.Label>
                                            <Form.Control name="lastName" value={personalInfo.lastName} onChange={handlePersonalInfoChange} required />
                                        </Form.Group>
                                    </Col>
                                    <Col md={4}>
                                        <Form.Group className="mb-3">
                                            <Form.Label className="fw-semibold">Phone *</Form.Label>
                                            <Form.Control name="phone" value={personalInfo.phone} onChange={handlePersonalInfoChange} required />
                                        </Form.Group>
                                    </Col>
                                </Row>

                                <Row>
                                    <Col md={4}>
                                        <Form.Group className="mb-3">
                                            <Form.Label className="fw-semibold">Date of Birth *</Form.Label>
                                            <Form.Control type="date" name="dateOfBirth" value={personalInfo.dateOfBirth} onChange={handlePersonalInfoChange} required />
                                        </Form.Group>
                                    </Col>
                                    <Col md={4}>
                                        <Form.Group className="mb-3">
                                            <Form.Label className="fw-semibold">Gender *</Form.Label>
                                            <Form.Select name="gender" value={personalInfo.gender} onChange={handlePersonalInfoChange} required>
                                                <option value="Male">Male</option>
                                                <option value="Female">Female</option>
                                                <option value="Other">Other</option>
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                    <Col md={4}>
                                        <Form.Group className="mb-3">
                                            <Form.Label className="fw-semibold">Emergency Contact</Form.Label>
                                            <Form.Control name="emergencyContact" value={personalInfo.emergencyContact} onChange={handlePersonalInfoChange} placeholder="Phone number" />
                                        </Form.Group>
                                    </Col>
                                </Row>

                                <h6 className="mt-4 mb-3 text-primary"><FaBuilding className="me-2" />Address Details</h6>
                                <Row>
                                    <Col md={12}>
                                        <Form.Group className="mb-3">
                                            <Form.Label className="fw-semibold">Street</Form.Label>
                                            <Form.Control name="street" value={personalInfo.street} onChange={handlePersonalInfoChange} />
                                        </Form.Group>
                                    </Col>
                                </Row>
                                <Row>
                                    <Col md={4}>
                                        <Form.Group className="mb-3">
                                            <Form.Label className="fw-semibold">City</Form.Label>
                                            <Form.Control name="city" value={personalInfo.city} onChange={handlePersonalInfoChange} />
                                        </Form.Group>
                                    </Col>
                                    <Col md={4}>
                                        <Form.Group className="mb-3">
                                            <Form.Label className="fw-semibold">State</Form.Label>
                                            <Form.Control name="state" value={personalInfo.state} onChange={handlePersonalInfoChange} />
                                        </Form.Group>
                                    </Col>
                                    <Col md={4}>
                                        <Form.Group className="mb-3">
                                            <Form.Label className="fw-semibold">ZIP Code</Form.Label>
                                            <Form.Control name="zipCode" value={personalInfo.zipCode} onChange={handlePersonalInfoChange} />
                                        </Form.Group>
                                    </Col>
                                </Row>

                                <Button type="submit" className="mt-3 btn-gradient-primary rounded-pill px-4" disabled={saving}>
                                    <FaSave className="me-2" />
                                    {saving ? 'Saving...' : 'Update Personal Info'}
                                </Button>
                            </Form>
                        </Card.Body>
                    </Card>
                </Tab>

                {/* Employment Details Tab */}
                <Tab eventKey="employment" title={<><FaBuilding className="me-2" />Employment</>}>
                    <Card className="border-0 shadow-sm uiverse-card">
                        <Card.Body className="p-4">
                            <h5 className="mb-4 text-primary">Job Profile</h5>
                            <Row>
                                <Col md={6}>
                                    <div className="mb-4">
                                        <label className="text-muted small fw-bold text-uppercase">Department</label>
                                        <p className="fs-5 mb-0">{employmentInfo.department}</p>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-4">
                                        <label className="text-muted small fw-bold text-uppercase">Designation</label>
                                        <p className="fs-5 mb-0">{employmentInfo.designation}</p>
                                    </div>
                                </Col>
                            </Row>
                            <Row>
                                <Col md={4}>
                                    <div className="mb-4">
                                        <label className="text-muted small fw-bold text-uppercase">Employment Type</label>
                                        <p className="fs-5 mb-0"><span className="badge bg-info-subtle text-info">{employmentInfo.employmentType}</span></p>
                                    </div>
                                </Col>
                                <Col md={4}>
                                    <div className="mb-4">
                                        <label className="text-muted small fw-bold text-uppercase">Work Location</label>
                                        <p className="fs-5 mb-0">{employmentInfo.workLocation}</p>
                                    </div>
                                </Col>
                                <Col md={4}>
                                    <div className="mb-4">
                                        <label className="text-muted small fw-bold text-uppercase">Joining Date</label>
                                        <p className="fs-5 mb-0">{employmentInfo.joiningDate || 'Not set'}</p>
                                    </div>
                                </Col>
                            </Row>
                            <Alert variant="info" className="mt-3 border-0 shadow-sm">
                                ℹ️ Employment details are managed by HR. Please contact your manager for changes.
                            </Alert>
                        </Card.Body>
                    </Card>
                </Tab>

                {/* Financial & Compliance Tab */}
                <Tab eventKey="financial" title={<><FaMoneyBillWave className="me-2" />Financial & Compliance</>}>
                    <Card className="border-0 shadow-sm uiverse-card">
                        <Card.Body className="p-4">
                            <Form onSubmit={handleUpdateFinancialInfo}>
                                <h5 className="mb-4 text-primary"><FaMoneyBillWave className="me-2" />Earnings Overview</h5>
                                <Row className="bg-light p-3 rounded-4 mb-4 mx-0 shadow-sm border">
                                    <Col md={4}>
                                        <label className="text-muted small fw-bold text-uppercase">Basic Salary</label>
                                        <p className="fs-4 fw-bold mb-0 text-success">₹{financialInfo.basicSalary.toLocaleString()}</p>
                                    </Col>
                                    <Col md={4}>
                                        <label className="text-muted small fw-bold text-uppercase">HRA</label>
                                        <p className="fs-4 fw-bold mb-0 text-primary">₹{financialInfo.hra.toLocaleString()}</p>
                                    </Col>
                                    <Col md={4}>
                                        <label className="text-muted small fw-bold text-uppercase">Pay Frequency</label>
                                        <p className="fs-5 mb-0">{financialInfo.payFrequency}</p>
                                    </Col>
                                </Row>

                                <h5 className="mb-4 text-primary"><FaBalanceScale className="me-2" />Compliance & Tax</h5>
                                <Row>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label className="fw-semibold">PAN Number</Form.Label>
                                            <Form.Control name="panNumber" value={financialInfo.panNumber} onChange={handleFinancialInfoChange} placeholder="Enter PAN" />
                                        </Form.Group>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label className="fw-semibold">Aadhaar Number</Form.Label>
                                            <Form.Control name="aadhaarNumber" value={financialInfo.aadhaarNumber} onChange={handleFinancialInfoChange} placeholder="12-digit Aadhaar" />
                                        </Form.Group>
                                    </Col>
                                </Row>
                                <Row>
                                    <Col md={4}>
                                        <label className="text-muted small fw-bold text-uppercase">Tax Regime</label>
                                        <p className="fs-6 mb-3"><span className="badge bg-warning text-dark">{financialInfo.taxRegime} Regime</span></p>
                                    </Col>
                                    <Col md={4}>
                                        <label className="text-muted small fw-bold text-uppercase">PF Account</label>
                                        <p className="fs-6 mb-3">{financialInfo.pfAccountNumber || 'Pending'}</p>
                                    </Col>
                                    <Col md={4}>
                                        <label className="text-muted small fw-bold text-uppercase">ESI Number</label>
                                        <p className="fs-6 mb-3">{financialInfo.esiNumber || 'Pending'}</p>
                                    </Col>
                                </Row>

                                <h5 className="mt-4 mb-4 text-primary"><FaUniversity className="me-2" />Bank Details</h5>
                                <Row>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label className="fw-semibold">Account Number</Form.Label>
                                            <Form.Control name="accountNumber" value={financialInfo.accountNumber} onChange={handleFinancialInfoChange} />
                                        </Form.Group>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label className="fw-semibold">Bank Name</Form.Label>
                                            <Form.Control name="bankName" value={financialInfo.bankName} onChange={handleFinancialInfoChange} />
                                        </Form.Group>
                                    </Col>
                                </Row>

                                <Row>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label className="fw-semibold">IFSC Code</Form.Label>
                                            <Form.Control name="ifscCode" value={financialInfo.ifscCode} onChange={handleFinancialInfoChange} />
                                        </Form.Group>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label className="fw-semibold">Account Holder Name</Form.Label>
                                            <Form.Control name="accountHolderName" value={financialInfo.accountHolderName} onChange={handleFinancialInfoChange} />
                                        </Form.Group>
                                    </Col>
                                </Row>

                                <Button type="submit" className="mt-3 btn-gradient-primary rounded-pill px-4" disabled={saving}>
                                    <FaSave className="me-2" />
                                    {saving ? 'Saving...' : 'Update Financial Details'}
                                </Button>
                            </Form>
                        </Card.Body>
                    </Card>
                </Tab>

                {/* Security Tab */}
                <Tab eventKey="password" title={<><FaLock className="me-2" />Security</>}>
                    <Card className="border-0 shadow-sm uiverse-card">
                        <Card.Body className="p-4">
                            <Alert variant="info" className="border-0 shadow-sm">
                                <FaLock className="me-2" /> Keep your account secure by using a strong password.
                            </Alert>
                            <Form onSubmit={handleChangePassword}>
                                <Row>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label className="fw-semibold">Current Password *</Form.Label>
                                            <Form.Control type="password" name="currentPassword" value={passwordData.currentPassword} onChange={handlePasswordChange} required />
                                        </Form.Group>
                                    </Col>
                                </Row>

                                <Row>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label className="fw-semibold">New Password *</Form.Label>
                                            <Form.Control type="password" name="newPassword" value={passwordData.newPassword} onChange={handlePasswordChange} required />
                                        </Form.Group>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label className="fw-semibold">Confirm New Password *</Form.Label>
                                            <Form.Control type="password" name="confirmPassword" value={passwordData.confirmPassword} onChange={handlePasswordChange} required />
                                        </Form.Group>
                                    </Col>
                                </Row>

                                <Button type="submit" className="mt-3 btn-gradient-danger rounded-pill px-4" disabled={saving}>
                                    <FaLock className="me-2" />
                                    {saving ? 'Changing...' : 'Change Password'}
                                </Button>
                            </Form>
                        </Card.Body>
                    </Card>
                </Tab>
            </Tabs>
        </Container>
    );
};

export default Profile;

import api from '../utils/api';

// --- Bonuses ---
const getBonuses = async (params) => {
    const response = await api.get('/bonuses', { params });
    return response.data;
};

const getMyBonuses = async (year) => {
    const response = await api.get('/bonuses/my-bonuses', { params: { year } });
    return response.data;
};

const createBonus = async (data) => {
    const response = await api.post('/bonuses', data);
    return response.data;
};

const approveBonus = async (id) => {
    const response = await api.put(`/bonuses/${id}/approve`, {});
    return response.data;
};

const rejectBonus = async (id, reason) => {
    const response = await api.put(`/bonuses/${id}/reject`, { reason });
    return response.data;
};

const recommendBonus = async (id) => {
    const response = await api.put(`/bonuses/${id}/recommend`, {});
    return response.data;
};

// --- Reimbursements ---
const getReimbursements = async (params) => {
    const response = await api.get('/reimbursements', { params });
    return response.data;
};

const getMyReimbursements = async (year) => {
    const response = await api.get('/reimbursements/my-claims', { params: { year } });
    return response.data;
};

const createReimbursement = async (formData) => {
    // Note: formData should be FormData object for file uploads
    const response = await api.post('/reimbursements', formData, {
        headers: {
            'Content-Type': 'multipart/form-data'
        }
    });
    return response.data;
};

const approveReimbursement = async (id) => {
    const response = await api.put(`/reimbursements/${id}/approve`, {});
    return response.data;
};

const rejectReimbursement = async (id, reason) => {
    const response = await api.put(`/reimbursements/${id}/reject`, { reason });
    return response.data;
};

const recommendReimbursement = async (id) => {
    const response = await api.put(`/reimbursements/${id}/recommend`, {});
    return response.data;
};

// --- Loans ---
const getLoans = async (params) => {
    const response = await api.get('/loans', { params });
    return response.data;
};

const getMyLoans = async () => {
    const response = await api.get('/loans/my-loans');
    return response.data;
};

const applyLoan = async (data) => {
    const response = await api.post('/loans/apply', data);
    return response.data;
};

const approveLoan = async (id) => {
    const response = await api.put(`/loans/${id}/approve`, {});
    return response.data;
};

const verifyLoan = async (id) => {
    const response = await api.put(`/loans/${id}/verify`, {});
    return response.data;
};

const rejectLoan = async (id, reason) => {
    const response = await api.put(`/loans/${id}/reject`, { reason });
    return response.data;
};

const disburseLoan = async (id) => {
    const response = await api.put(`/loans/${id}/disburse`, {});
    return response.data;
};

// --- Compliance ---
const calculateCompliance = async (data) => {
    const response = await api.post('/compliance/calculate', data);
    return response.data;
};

const financeService = {
    getBonuses,
    getMyBonuses,
    createBonus,
    approveBonus,
    rejectBonus,
    getReimbursements,
    getMyReimbursements,
    createReimbursement,
    approveReimbursement,
    rejectReimbursement,
    recommendReimbursement,
    recommendBonus,
    getLoans,
    getMyLoans,
    applyLoan,
    approveLoan,
    verifyLoan,
    rejectLoan,

    disburseLoan,
    calculateCompliance
};

export default financeService;

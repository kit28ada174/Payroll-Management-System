import api from '../utils/api';

// Leave APIs
export const applyLeave = async (data) => {
    const response = await api.post('/leaves/apply', data);
    return response.data;
};

export const getMyLeaves = async () => {
    const response = await api.get('/leaves/my-leaves');
    return response.data;
};

export const getPendingLeaves = async () => {
    const response = await api.get('/leaves/pending');
    return response.data;
};

export const approveLeave = async (id, comment) => {
    const response = await api.put(`/leaves/${id}/approve`, { comment });
    return response.data;
};

export const rejectLeave = async (id, rejectedReason) => {
    const response = await api.put(`/leaves/${id}/reject`, { rejectedReason });
    return response.data;
};

export const cancelLeave = async (id) => {
    const response = await api.delete(`/leaves/${id}`);
    return response.data;
};

export const getLeaveBalance = async (employeeId, year) => {
    const response = await api.get(`/leaves/balance/${employeeId}`, {
        params: { year }
    });
    return response.data;
};

export const getMyLeaveBalance = async (year) => {
    const response = await api.get('/leaves/my-balance', {
        params: { year }
    });
    return response.data;
};

export const getLeaveCalendar = async (month, year) => {
    const response = await api.get('/leaves/calendar', {
        params: { month, year }
    });
    return response.data;
};

export const getLeaveAnalytics = async (year) => {
    const response = await api.get('/leaves/analytics', {
        params: { year }
    });
    return response.data;
};

export const addLeaveComment = async (id, comment) => {
    const response = await api.post(`/leaves/${id}/comment`, { comment });
    return response.data;
};

export default {
    applyLeave,
    getMyLeaves,
    getPendingLeaves,
    approveLeave,
    rejectLeave,
    cancelLeave,
    getLeaveBalance,
    getLeaveCalendar,
    getLeaveAnalytics,
    addLeaveComment
};

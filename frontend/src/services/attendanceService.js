import api from '../utils/api';

// Attendance APIs
export const clockIn = async (data) => {
    const response = await api.post('/attendance/clock-in', data);
    return response.data;
};

export const clockOut = async (data) => {
    const response = await api.post('/attendance/clock-out', data);
    return response.data;
};

export const getMyAttendance = async (month, year) => {
    const response = await api.get('/attendance/my-attendance', {
        params: { month, year }
    });
    return response.data;
};

export const getTodayStatus = async () => {
    const response = await api.get('/attendance/today-status');
    return response.data;
};

export const getEmployeeAttendance = async (employeeId, month, year) => {
    const response = await api.get(`/attendance/employee/${employeeId}`, {
        params: { month, year }
    });
    return response.data;
};

export const getAttendanceReport = async (filters) => {
    const response = await api.get('/attendance/report', {
        params: filters
    });
    return response.data;
};

export const regularizeAttendance = async (id, data) => {
    const response = await api.put(`/attendance/${id}`, data);
    return response.data;
};

export const getAttendanceAnalytics = async (month, year) => {
    const response = await api.get('/attendance/analytics', {
        params: { month, year }
    });
    return response.data;
};

export const getDailyStats = async () => {
    const response = await api.get('/attendance/stats/today');
    return response.data;
};

// Shift APIs
export const getShifts = async () => {
    const response = await api.get('/shifts');
    return response.data;
};

export const createShift = async (data) => {
    const response = await api.post('/shifts', data);
    return response.data;
};

export const updateShift = async (id, data) => {
    const response = await api.put(`/shifts/${id}`, data);
    return response.data;
};

export const deleteShift = async (id) => {
    const response = await api.delete(`/shifts/${id}`);
    return response.data;
};

export const assignShift = async (employeeId, shiftId) => {
    const response = await api.post('/shifts/assign', {
        employeeId,
        shiftId
    });
    return response.data;
};

export default {
    clockIn,
    clockOut,
    getMyAttendance,
    getTodayStatus,
    getEmployeeAttendance,
    getAttendanceReport,
    regularizeAttendance,
    getAttendanceAnalytics,
    getDailyStats,
    getShifts,
    createShift,
    updateShift,
    deleteShift,
    assignShift
};

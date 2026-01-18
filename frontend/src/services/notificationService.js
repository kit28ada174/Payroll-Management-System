import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Notification APIs
export const getNotifications = async (page = 1, limit = 20, unreadOnly = false) => {
    const response = await axios.get(`${API_URL}/notifications`, {
        params: { page, limit, unreadOnly }
    });
    return response.data;
};

export const markAsRead = async (id) => {
    const response = await axios.put(`${API_URL}/notifications/${id}/read`);
    return response.data;
};

export const markAllAsRead = async () => {
    const response = await axios.put(`${API_URL}/notifications/read-all`);
    return response.data;
};

export const deleteNotification = async (id) => {
    const response = await axios.delete(`${API_URL}/notifications/${id}`);
    return response.data;
};

export const clearAllRead = async () => {
    const response = await axios.delete(`${API_URL}/notifications/clear-all`);
    return response.data;
};

export const getUnreadCount = async () => {
    const response = await axios.get(`${API_URL}/notifications/unread-count`);
    return response.data;
};

// Announcement APIs
export const getAnnouncements = async (page = 1, limit = 10) => {
    const response = await axios.get(`${API_URL}/announcements`, {
        params: { page, limit }
    });
    return response.data;
};

export const getAnnouncementDetails = async (id) => {
    const response = await axios.get(`${API_URL}/announcements/${id}`);
    return response.data;
};

export const createAnnouncement = async (data) => {
    const response = await axios.post(`${API_URL}/announcements`, data);
    return response.data;
};

export const updateAnnouncement = async (id, data) => {
    const response = await axios.put(`${API_URL}/announcements/${id}`, data);
    return response.data;
};

export const deleteAnnouncement = async (id) => {
    const response = await axios.delete(`${API_URL}/announcements/${id}`);
    return response.data;
};

export const toggleLike = async (id) => {
    const response = await axios.post(`${API_URL}/announcements/${id}/like`);
    return response.data;
};

export const addComment = async (id, comment) => {
    const response = await axios.post(`${API_URL}/announcements/${id}/comment`, { comment });
    return response.data;
};

export default {
    getNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearAllRead,
    getUnreadCount,
    getAnnouncements,
    getAnnouncementDetails,
    createAnnouncement,
    updateAnnouncement,
    deleteAnnouncement,
    toggleLike,
    addComment
};

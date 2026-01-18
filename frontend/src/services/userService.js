import api from '../utils/api';
import { toast } from 'react-toastify';

export const getAllUsers = async () => {
    try {
        const response = await api.get('/users');
        return response.data;
    } catch (error) {
        console.error('UserService Error:', error);
        throw error.response?.data?.message || error.message || 'Error fetching users';
    }
};

export const updateUserRole = async (id, role) => {
    try {
        const response = await api.put(`/users/${id}/role`, { role });
        toast.success('User role updated successfully');
        return response.data;
    } catch (error) {
        toast.error(error.response?.data?.message || 'Error updating role');
        throw error;
    }
};

export const updateUser = async (id, data) => {
    try {
        const response = await api.put(`/users/${id}`, data);
        toast.success('User updated successfully');
        return response.data;
    } catch (error) {
        toast.error(error.response?.data?.message || 'Error updating user');
        throw error;
    }
};

export const deleteUser = async (id) => {
    try {
        const response = await api.delete(`/users/${id}`);
        toast.success('User deleted successfully');
        return response.data;
    } catch (error) {
        toast.error(error.response?.data?.message || 'Error deleting user');
        throw error;
    }
};

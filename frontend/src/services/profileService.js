import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Profile APIs
export const getMyProfile = async () => {
    const response = await axios.get(`${API_URL}/profile/me`);
    return response.data;
};

export const updateProfile = async (data) => {
    const response = await axios.put(`${API_URL}/profile/update`, data);
    return response.data;
};

export const uploadProfilePhoto = async (file) => {
    const formData = new FormData();
    formData.append('profilePicture', file);

    const response = await axios.post(`${API_URL}/profile/upload-photo`, formData, {
        headers: {
            'Content-Type': 'multipart/form-data'
        }
    });
    return response.data;
};

export const uploadDocument = async (file, type, expiryDate) => {
    const formData = new FormData();
    formData.append('document', file);
    formData.append('type', type);
    if (expiryDate) {
        formData.append('expiryDate', expiryDate);
    }

    const response = await axios.post(`${API_URL}/profile/upload-document`, formData, {
        headers: {
            'Content-Type': 'multipart/form-data'
        }
    });
    return response.data;
};

export const getDocuments = async () => {
    const response = await axios.get(`${API_URL}/profile/documents`);
    return response.data;
};

export const deleteDocument = async (id) => {
    const response = await axios.delete(`${API_URL}/profile/document/${id}`);
    return response.data;
};

export const updateBankDetails = async (data) => {
    const response = await axios.put(`${API_URL}/profile/bank-details`, data);
    return response.data;
};

export const addDependent = async (data) => {
    const response = await axios.post(`${API_URL}/profile/add-dependent`, data);
    return response.data;
};

export const removeDependent = async (id) => {
    const response = await axios.delete(`${API_URL}/profile/dependent/${id}`);
    return response.data;
};

export const updateNominees = async (nominees) => {
    const response = await axios.put(`${API_URL}/profile/update-nominee`, { nominees });
    return response.data;
};

export default {
    getMyProfile,
    updateProfile,
    uploadProfilePhoto,
    uploadDocument,
    getDocuments,
    deleteDocument,
    updateBankDetails,
    addDependent,
    removeDependent,
    updateNominees
};

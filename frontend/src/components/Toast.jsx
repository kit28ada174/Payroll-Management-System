import React, { useState, useEffect } from 'react';
import { Toast as BSToast, ToastContainer } from 'react-bootstrap';

let toastId = 0;
const toastListeners = [];

export const showToast = (message, type = 'success') => {
    toastListeners.forEach(listener => listener({ id: toastId++, message, type }));
};

const Toast = () => {
    const [toasts, setToasts] = useState([]);

    useEffect(() => {
        const listener = (toast) => {
            setToasts(prev => [...prev, toast]);
            setTimeout(() => {
                setToasts(prev => prev.filter(t => t.id !== toast.id));
            }, 4000);
        };

        toastListeners.push(listener);

        return () => {
            const index = toastListeners.indexOf(listener);
            if (index > -1) {
                toastListeners.splice(index, 1);
            }
        };
    }, []);

    const removeToast = (id) => {
        setToasts(prev => prev.filter(t => t.id !== id));
    };

    return (
        <ToastContainer position="top-end" className="p-3 toast-container">
            {toasts.map(toast => (
                <BSToast
                    key={toast.id}
                    onClose={() => removeToast(toast.id)}
                    show={true}
                    delay={4000}
                    autohide
                    bg={toast.type}
                >
                    <BSToast.Header>
                        <strong className="me-auto">
                            {toast.type === 'success' ? '✓ Success' :
                                toast.type === 'danger' ? '✗ Error' :
                                    toast.type === 'warning' ? '⚠ Warning' : 'ℹ Info'}
                        </strong>
                    </BSToast.Header>
                    <BSToast.Body className={toast.type === 'dark' ? 'text-white' : ''}>
                        {toast.message}
                    </BSToast.Body>
                </BSToast>
            ))}
        </ToastContainer>
    );
};

export default Toast;

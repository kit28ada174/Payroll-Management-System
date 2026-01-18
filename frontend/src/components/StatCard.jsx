import React, { useState, useEffect } from 'react';
import { Card } from 'react-bootstrap';
import { motion } from 'framer-motion';

const StatCard = ({ title, value, icon, color = 'primary', prefix = '', suffix = '' }) => {
    const [count, setCount] = useState(0);

    useEffect(() => {
        if (typeof value !== 'number') {
            setCount(value);
            return;
        }

        let start = 0;
        const end = value;
        const duration = 1000;
        const increment = end / (duration / 16);

        const timer = setInterval(() => {
            start += increment;
            if (start >= end) {
                setCount(end);
                clearInterval(timer);
            } else {
                setCount(Math.floor(start));
            }
        }, 16);

        return () => clearInterval(timer);
    }, [value]);

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
        >
            <Card className="stat-card h-100 border-0">
                <Card.Body>
                    <div className="d-flex justify-content-between align-items-start">
                        <div>
                            <p className="text-muted mb-1 small">{title}</p>
                            <h3 className={`mb-0 text-${color} fw-bold`}>
                                {prefix}{typeof count === 'number' ? count.toLocaleString() : count}{suffix}
                            </h3>
                        </div>
                        <div className={`bg-${color} bg-opacity-10 p-3 rounded-3`}>
                            {icon}
                        </div>
                    </div>
                </Card.Body>
            </Card>
        </motion.div>
    );
};

export default StatCard;

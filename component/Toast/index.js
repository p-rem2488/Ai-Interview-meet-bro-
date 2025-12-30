import React, { useEffect } from 'react';
import styles from './index.module.css';
import { X } from 'lucide-react';

const Toast = ({ message, type = 'info', onClose, duration = 5000 }) => {
    useEffect(() => {
        if (duration) {
            const timer = setTimeout(() => {
                onClose();
            }, duration);
            return () => clearTimeout(timer);
        }
    }, [duration, onClose]);

    return (
        <div className={`${styles.toast} ${styles[type]}`}>
            <span className={styles.message}>{message}</span>
            <button className={styles.closeBtn} onClick={onClose}>
                <X size={18} />
            </button>
        </div>
    );
};

export default Toast;

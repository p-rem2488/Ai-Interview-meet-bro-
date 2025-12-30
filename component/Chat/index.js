import { useState, useEffect, useRef } from 'react';
import { Send, X } from 'lucide-react';
import styles from './index.module.css';

const Chat = ({ socket, roomId, myId, userName, onClose }) => {
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const messagesEndRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    useEffect(() => {
        if (!socket) return;

        const handleMessage = (data) => {
            setMessages(prev => [...prev, { ...data, isOwn: false }]);
        };

        socket.on('chat-message', handleMessage);

        return () => {
            socket.off('chat-message', handleMessage);
        };
    }, [socket]);

    const sendMessage = (e) => {
        e.preventDefault();
        if (!input.trim()) return;

        const messageData = {
            roomId,
            message: input.trim(),
            userId: myId,
            userName: userName || 'You',
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };

        socket.emit('chat-message', messageData);
        setMessages(prev => [...prev, { ...messageData, isOwn: true }]);
        setInput('');
    };

    return (
        <div className={styles.container}>
            <div className={styles.header}>
                <span>In-call messages</span>
                <button onClick={onClose} className={styles.closeBtn}>
                    <X size={20} />
                </button>
            </div>

            <div className={styles.messages}>
                {messages.map((msg, index) => (
                    <div key={index} className={`${styles.message} ${msg.isOwn ? styles.own : styles.other}`}>
                        <div className={styles.meta}>
                            {msg.isOwn ? 'You' : msg.userName} • {msg.time}
                        </div>
                        <div className={styles.content}>
                            {msg.message}
                        </div>
                    </div>
                ))}
                <div ref={messagesEndRef} />
            </div>

            <form onSubmit={sendMessage} className={styles.inputArea}>
                <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Send a message..."
                    className={styles.input}
                />
                <button type="submit" className={styles.sendBtn} disabled={!input.trim()}>
                    <Send size={20} />
                </button>
            </form>
        </div>
    );
};

export default Chat;

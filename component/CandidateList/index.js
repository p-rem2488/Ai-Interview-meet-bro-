import { Users, ShieldAlert } from 'lucide-react';
import styles from './index.module.css';

const CandidateList = ({ users, myId, voiceAnalysis, scores, alerts }) => {

    const getScoreColor = (score) => {
        if (score >= 80) return styles.high;
        if (score >= 50) return styles.medium;
        return styles.low;
    };

    return (
        <div className={styles.container}>
            <div className={styles.header}>
                <span>Candidates ({users.length})</span>
                <Users size={18} />
            </div>
            <div className={styles.list}>
                {users.map(user => (
                    <div key={user.id} className={styles.item}>
                        <div className={styles.nameRow}>
                            <span>{user.name} {user.id === myId ? '(You)' : ''}</span>
                        </div>
                        <div className={styles.scoreRow}>
                            <span>Integrity Score:</span>
                            <span className={`${styles.score} ${getScoreColor(scores[user.id] || 100)}`}>
                                {scores[user.id] || 100}%
                            </span>
                        </div>
                        {user.id === myId && voiceAnalysis && (
                            <div className={styles.voiceStatus}>
                                <div className={`${styles.voiceDot} ${voiceAnalysis.isArtificial ? styles.artificial : ''}`} />
                                <span>Voice: {voiceAnalysis.isArtificial ? 'Artificial Detected' : 'Natural'} ({Math.round(voiceAnalysis.voiceScore)})</span>
                            </div>
                        )}
                        {alerts[user.id] && (
                            <div className={styles.alert}>
                                <ShieldAlert size={12} style={{ display: 'inline', marginRight: '4px' }} />
                                {alerts[user.id]}
                            </div>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
};

export default CandidateList;

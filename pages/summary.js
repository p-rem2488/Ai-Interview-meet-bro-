import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';
import styles from '@/styles/summary.module.css';

export default function Summary() {
    const router = useRouter();
    const [score, setScore] = useState(100);
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!router.isReady) return;

        const { score: scoreQuery, history: historyQuery } = router.query;

        if (scoreQuery) setScore(parseInt(scoreQuery));
        if (historyQuery) {
            try {
                setHistory(JSON.parse(historyQuery));
            } catch (e) {
                console.error("Failed to parse history", e);
            }
        }
        setLoading(false);
    }, [router.isReady, router.query]);

    if (loading) return <div className={styles.container}>Loading...</div>;

    const isPass = score >= 70;

    return (
        <div className={styles.container}>
            <div className={styles.card}>
                <h1 className={styles.title}>Meeting Summary</h1>

                <div className={`${styles.scoreCircle} ${isPass ? styles.pass : styles.fail}`}>
                    {score}%
                </div>

                <div className={`${styles.status} ${isPass ? styles.pass : styles.fail}`}>
                    {isPass ? 'PASSED' : 'FLAGGED FOR REVIEW'}
                </div>

                <div className={styles.violations}>
                    <h3>Violation History</h3>
                    {history.length === 0 ? (
                        <p style={{ color: '#9aa0a6', textAlign: 'center', marginTop: '10px' }}>No violations detected. Great job!</p>
                    ) : (
                        history.map((item, index) => (
                            <div key={index} className={styles.violationItem}>
                                <div>
                                    <span className={styles.violationType}>{item.type.toUpperCase()}</span>
                                    <div style={{ fontSize: '0.9rem' }}>{item.message}</div>
                                </div>
                                <span className={styles.violationTime}>{item.time}</span>
                            </div>
                        ))
                    )}
                </div>

                <button onClick={() => router.push('/')} className={styles.homeBtn}>
                    Back to Home
                </button>
            </div>
        </div>
    );
}

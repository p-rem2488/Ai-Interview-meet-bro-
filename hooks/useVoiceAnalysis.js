import { useEffect, useState, useRef } from 'react';

const useVoiceAnalysis = (stream, socket, roomId, myId) => {
    const [voiceScore, setVoiceScore] = useState(100);
    const [isArtificial, setIsArtificial] = useState(false);
    const [metrics, setMetrics] = useState({ variance: 0, jitter: 0, pitch: 0, threshold: 0 });
    const audioContextRef = useRef(null);
    const analyserRef = useRef(null);
    const sourceRef = useRef(null);
    const lastAlertTime = useRef(0);

    useEffect(() => {
        if (!stream) return;

        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const analyser = audioContext.createAnalyser();
        analyser.fftSize = 2048;

        const source = audioContext.createMediaStreamSource(stream);
        source.connect(analyser);

        audioContextRef.current = audioContext;
        analyserRef.current = analyser;
        sourceRef.current = source;

        const bufferLength = analyser.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);

        let pitchHistory = [];
        const historySize = 50;

        const analyze = () => {
            if (!analyserRef.current) return;

            analyserRef.current.getByteFrequencyData(dataArray);

            // Calculate average volume to detect silence
            let sum = 0;
            for (let i = 0; i < bufferLength; i++) {
                sum += dataArray[i];
            }
            const average = sum / bufferLength;

            if (average > 20) { // Increased threshold for silence to avoid background noise
                // Find dominant frequency (simple pitch detection)
                let maxVal = -1;
                let maxIndex = -1;
                for (let i = 0; i < bufferLength; i++) {
                    if (dataArray[i] > maxVal) {
                        maxVal = dataArray[i];
                        maxIndex = i;
                    }
                }

                pitchHistory.push(maxIndex);
                if (pitchHistory.length > historySize) {
                    pitchHistory.shift();
                }

                // Calculate variance of pitch
                if (pitchHistory.length === historySize) {
                    const mean = pitchHistory.reduce((a, b) => a + b, 0) / historySize;
                    const variance = pitchHistory.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / historySize;

                    // Calculate Jitter (frame-to-frame instability)
                    // Natural voice has micro-fluctuations (high jitter relative to change)
                    // AI often has smooth transitions (low jitter)
                    let jitter = 0;
                    for (let i = 1; i < historySize; i++) {
                        jitter += Math.abs(pitchHistory[i] - pitchHistory[i - 1]);
                    }
                    jitter = jitter / historySize;

                    let newScore = 100;
                    let detectedArtificial = false;

                    const meanPitch = mean; // Average bin index

                    // NEW HEURISTIC based on observed data:
                    // Google Assistant: V=150-33,000, P=70-200
                    // Natural voice: V should be much lower (< 100)
                    // 
                    // Detection: If variance is HIGH (> 100), it's likely AI
                    const varianceThreshold = 100; // Threshold to catch AI starting at V=150

                    if (variance > varianceThreshold) {
                        newScore = 40; // High variance = AI voice
                        detectedArtificial = true;
                    } else if (variance < 10) {
                        newScore = 80; // Very low variance = maybe robotic
                    } else {
                        newScore = 95 + (Math.random() * 5); // Natural fluctuation
                    }

                    setIsArtificial(detectedArtificial);
                    setVoiceScore(prev => (prev * 0.9) + (newScore * 0.1)); // Smooth transition
                    setMetrics({ variance, jitter, pitch: meanPitch, threshold: varianceThreshold });

                    // Broadcast alert if artificial detected
                    // Edge-triggered: Only alert once when the violation starts.
                    // Reset the flag when voice becomes natural again.
                    if (detectedArtificial) {
                        console.log(`AI Voice Detected! V=${variance.toFixed(1)}, Threshold=${varianceThreshold}`);
                        if (!lastAlertTime.current && socket && roomId && myId) { // Using lastAlertTime as a boolean flag for "hasAlerted"
                            lastAlertTime.current = 1; // Set flag
                            console.log("🚨 Sending AI voice detection alert!");
                            socket.emit('detection-alert', {
                                roomId,
                                type: 'voice',
                                message: 'Artificial voice detected!',
                                userId: myId
                            });
                        }
                    } else {
                        lastAlertTime.current = 0; // Reset flag when natural
                    }
                }
            }

            requestAnimationFrame(analyze);
        };

        analyze();

        return () => {
            if (audioContextRef.current) {
                audioContextRef.current.close();
            }
        };
    }, [stream, socket, roomId, myId]);

    return { voiceScore, isArtificial, metrics };
};

export default useVoiceAnalysis;

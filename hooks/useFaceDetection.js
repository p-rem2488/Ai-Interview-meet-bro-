import { useEffect, useRef, useState } from 'react';
import * as tf from '@tensorflow/tfjs';
import * as blazeface from '@tensorflow-models/blazeface';

const useFaceDetection = (stream, socket, roomId, myId) => {
    const videoRef = useRef(null);
    const [model, setModel] = useState(null);
    const [faceCount, setFaceCount] = useState(0);
    const hasAlertedRef = useRef(false);

    useEffect(() => {
        const loadModel = async () => {
            try {
                const loadedModel = await blazeface.load();
                setModel(loadedModel);
                console.log("Blazeface model loaded");
            } catch (err) {
                console.error("Failed to load Blazeface model", err);
            }
        };
        loadModel();
    }, []);

    useEffect(() => {
        if (!stream || !model) return;

        const video = document.createElement('video');
        video.srcObject = stream;
        video.play();
        videoRef.current = video;

        const detectFaces = async () => {
            if (!videoRef.current || videoRef.current.readyState !== 4) {
                requestAnimationFrame(detectFaces);
                return;
            }

            try {
                const predictions = await model.estimateFaces(videoRef.current, false);
                setFaceCount(predictions.length);

                if (predictions.length > 1) {
                    if (!hasAlertedRef.current) {
                        console.warn("Multiple faces detected!", predictions.length);
                        if (socket && roomId && myId) {
                            socket.emit('detection-alert', {
                                roomId,
                                type: 'face',
                                message: 'Multiple people detected in camera feed!',
                                userId: myId
                            });
                            hasAlertedRef.current = true;
                        }
                    }
                } else {
                    hasAlertedRef.current = false; // Reset when back to single face
                }
            } catch (err) {
                console.error("Face detection error:", err);
            }

            // Check every 500ms to avoid overwhelming the CPU
            setTimeout(() => requestAnimationFrame(detectFaces), 500);
        };

        detectFaces();

        return () => {
            if (videoRef.current) {
                videoRef.current.pause();
                videoRef.current.srcObject = null;
            }
        };
    }, [stream, model, socket, roomId, myId]);

    return faceCount;
};

export default useFaceDetection;

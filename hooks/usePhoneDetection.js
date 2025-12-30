import { useEffect, useRef, useState } from 'react';
import * as tf from '@tensorflow/tfjs';
import * as cocoSsd from '@tensorflow-models/coco-ssd';

const usePhoneDetection = (stream, socket, roomId, myId) => {
  const videoRef = useRef(null);
  const [model, setModel] = useState(null);
  const [isPhoneDetected, setIsPhoneDetected] = useState(false);

  useEffect(() => {
    const loadModel = async () => {
      try {
        const loadedModel = await cocoSsd.load();
        setModel(loadedModel);
        console.log("COCO-SSD model loaded");
      } catch (err) {
        console.error("Failed to load COCO-SSD model", err);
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

    const detectFrame = async () => {
      if (!videoRef.current || videoRef.current.readyState !== 4) {
        requestAnimationFrame(detectFrame);
        return;
      }

      try {
        const predictions = await model.detect(videoRef.current);
        const phone = predictions.find(p => p.class === 'cell phone');

        if (phone) {
          if (!isPhoneDetected) { // Only trigger if state changes to avoid spamming
            console.warn("Phone detected!", phone);
            setIsPhoneDetected(true);
            if (socket && roomId && myId) {
              socket.emit('detection-alert', {
                roomId,
                type: 'phone',
                message: 'Cell phone detected in camera feed!',
                userId: myId
              });
            }
          }
        } else {
          setIsPhoneDetected(false);
        }
      } catch (err) {
        console.error("Detection error:", err);
      }

      requestAnimationFrame(detectFrame);
    };

    detectFrame();

    return () => {
      if (videoRef.current) {
        videoRef.current.pause();
        videoRef.current.srcObject = null;
      }
    };
  }, [stream, model, socket, roomId, myId, isPhoneDetected]); // Added dependencies

  return isPhoneDetected;
};

export default usePhoneDetection;

import { useEffect } from 'react';

const useTabFocus = (socket, roomId, myId) => {
    useEffect(() => {
        const handleVisibilityChange = () => {
            if (document.hidden) {
                console.warn("Tab switched or minimized!");
                if (socket && roomId && myId) {
                    socket.emit('detection-alert', {
                        roomId,
                        type: 'tab',
                        message: 'User switched tabs!',
                        userId: myId
                    });
                }
            }
        };

        const handleWindowBlur = () => {
            console.warn("Window lost focus!");
            // Optional: alert on blur as well
        };

        document.addEventListener("visibilitychange", handleVisibilityChange);
        window.addEventListener("blur", handleWindowBlur);

        return () => {
            document.removeEventListener("visibilitychange", handleVisibilityChange);
            window.removeEventListener("blur", handleWindowBlur);
        };
    }, [socket, roomId, myId]);
};

export default useTabFocus;

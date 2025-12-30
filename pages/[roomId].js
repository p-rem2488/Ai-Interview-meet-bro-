import { useEffect, useState } from "react";
import { cloneDeep } from "lodash";
import { useSession } from "next-auth/react";

import { useSocket } from "@/context/socket";
import usePeer from "@/hooks/usePeer";
import useMediaStream from "@/hooks/useMediaStream";
import usePlayer from "@/hooks/usePlayer";
import usePhoneDetection from "@/hooks/usePhoneDetection";
import useTabFocus from "@/hooks/useTabFocus";
import useFaceDetection from "@/hooks/useFaceDetection";
import useVoiceAnalysis from "@/hooks/useVoiceAnalysis";

import Player from "@/component/Player";
import Bottom from "@/component/Bottom";
import CopySection from "@/component/CopySection";
import Toast from "@/component/Toast";
import CandidateList from "@/component/CandidateList";
import Chat from "@/component/Chat";

import styles from "@/styles/room.module.css";
import { useRouter } from "next/router";

const Room = () => {
  const socket = useSocket();
  const router = useRouter();
  const { roomId } = router.query;
  const { peer, myId } = usePeer();
  const { stream } = useMediaStream();
  const { data: session } = useSession();
  const {
    players,
    setPlayers,
    playerHighlighted,
    nonHighlightedPlayers,
    toggleAudio,
    toggleVideo,
    leaveRoom
  } = usePlayer(myId, roomId, peer);

  const [users, setUsers] = useState([])
  const [toast, setToast] = useState(null);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [scores, setScores] = useState({});
  const [alerts, setAlerts] = useState({});
  const [alertHistory, setAlertHistory] = useState([]);

  // Integrate detection hooks
  console.log("Room Hooks Props:", { socket: !!socket, roomId, myId });
  usePhoneDetection(stream, socket, roomId, myId);
  useTabFocus(socket, roomId, myId);
  useFaceDetection(stream, socket, roomId, myId);
  const voiceAnalysis = useVoiceAnalysis(stream, socket, roomId, myId);

  useEffect(() => {
    // Initialize scores for new users
    const newScores = { ...scores };
    Object.keys(players).forEach(playerId => {
      if (!newScores[playerId]) {
        newScores[playerId] = 100;
      }
    });
    // Also init for self
    if (myId && !newScores[myId]) {
      newScores[myId] = 100;
    }
    setScores(newScores);
  }, [players, myId]);

  useEffect(() => {
    if (!socket) return;
    const handleDetectionAlert = (data) => {
      console.log("Received alert:", data);
      setToast(data);

      const { userId, type, message } = data;
      setScores(prev => ({
        ...prev,
        [userId]: Math.max(0, (prev[userId] || 100) - 5) // Deduct 5 points per alert
      }));

      setAlerts(prev => ({
        ...prev,
        [userId]: message
      }));

      if (userId === myId) {
        setAlertHistory(prev => [...prev, { type, message, time: new Date().toLocaleTimeString() }]);
      }

      // Clear alert message after 3 seconds
      setTimeout(() => {
        setAlerts(prev => {
          const next = { ...prev };
          delete next[userId];
          return next;
        });
      }, 3000);
    };

    socket.on('detection-alert', handleDetectionAlert);

    return () => {
      socket.off('detection-alert', handleDetectionAlert);
    };
  }, [socket, myId]);

  const handleLeaveRoom = () => {
    leaveRoom(); // Disconnects socket/peer
    const myScore = scores[myId] || 100;
    const history = JSON.stringify(alertHistory);
    router.push({
      pathname: '/summary',
      query: { score: myScore, history }
    });
  };

  useEffect(() => {
    if (!socket || !peer || !stream) return;
    const myName = session?.user?.name || session?.user?.email || 'Guest';

    const handleUserConnected = (newUser, userName) => {
      console.log(`user connected in room with userId ${newUser} and name ${userName}`);

      const call = peer.call(newUser, stream, {
        metadata: { name: myName }
      });

      call.on("stream", (incomingStream) => {
        console.log(`incoming stream from ${newUser}`);
        setPlayers((prev) => ({
          ...prev,
          [newUser]: {
            url: incomingStream,
            muted: true,
            playing: true,
            name: userName // Name from socket
          },
        }));

        setUsers((prev) => ({
          ...prev,
          [newUser]: call
        }))
      });
    };
    socket.on("user-connected", handleUserConnected);

    return () => {
      socket.off("user-connected", handleUserConnected);
    };
  }, [peer, setPlayers, socket, stream, session]);

  useEffect(() => {
    if (!socket) return;
    const handleToggleAudio = (userId) => {
      console.log(`user with id ${userId} toggled audio`);
      setPlayers((prev) => {
        const copy = cloneDeep(prev);
        if (!copy[userId]) return prev;
        copy[userId].muted = !copy[userId].muted;
        return { ...copy };
      });
    };

    const handleToggleVideo = (userId) => {
      console.log(`user with id ${userId} toggled video`);
      setPlayers((prev) => {
        const copy = cloneDeep(prev);
        if (!copy[userId]) return prev;
        copy[userId].playing = !copy[userId].playing;
        return { ...copy };
      });
    };

    const handleUserLeave = (userId) => {
      console.log(`user ${userId} is leaving the room`);
      users[userId]?.close()
      const playersCopy = cloneDeep(players);
      delete playersCopy[userId];
      setPlayers(playersCopy);
    }
    socket.on("user-toggle-audio", handleToggleAudio);
    socket.on("user-toggle-video", handleToggleVideo);
    socket.on("user-leave", handleUserLeave);
    return () => {
      socket.off("user-toggle-audio", handleToggleAudio);
      socket.off("user-toggle-video", handleToggleVideo);
      socket.off("user-leave", handleUserLeave);
    };
  }, [players, setPlayers, socket, users]);

  useEffect(() => {
    if (!peer || !stream) return;
    peer.on("call", (call) => {
      const { peer: callerId, metadata } = call;
      call.answer(stream);

      call.on("stream", (incomingStream) => {
        console.log(`incoming stream from ${callerId}`);
        setPlayers((prev) => ({
          ...prev,
          [callerId]: {
            url: incomingStream,
            muted: true,
            playing: true,
            name: metadata?.name || 'User' // Name from metadata
          },
        }));

        setUsers((prev) => ({
          ...prev,
          [callerId]: call
        }))
      });
    });
  }, [peer, setPlayers, stream]);

  useEffect(() => {
    if (!stream || !myId) return;
    const myName = session?.user?.name || session?.user?.email || 'Guest';
    console.log(`setting my stream ${myId}`);
    setPlayers((prev) => ({
      ...prev,
      [myId]: {
        url: stream,
        muted: true,
        playing: true,
        name: myName
      },
    }));
  }, [myId, setPlayers, stream, session]);

  // Update join-room emit
  useEffect(() => {
    if (socket && roomId && myId && session) {
      const myName = session?.user?.name || session?.user?.email || 'Guest';
      socket.emit('join-room', roomId, myId, myName);
    }
  }, [socket, roomId, myId, session]);


  if (!myId || !stream || !playerHighlighted) {
    return (
      <div className={styles.activePlayerContainer}>
        <div className={styles.loading}>
          <h1>Loading...</h1>
          {!myId && <p>Initializing Peer Connection...</p>}
          {!stream && <p>Accessing Camera/Microphone...</p>}
          {myId && stream && !playerHighlighted && <p>Setting up media player...</p>}
        </div>
      </div>
    );
  }

  const candidateListUsers = Object.keys(players).map(id => ({
    id,
    name: players[id].name || 'User'
  }));

  return (
    <>
      {toast && (
        <Toast
          message={toast.message}
          type="warning"
          onClose={() => setToast(null)}
        />
      )}

      <CandidateList
        users={candidateListUsers}
        socket={socket}
        myId={myId}
        voiceAnalysis={voiceAnalysis}
        scores={scores}
        alerts={alerts}
      />

      {isChatOpen && (
        <Chat
          socket={socket}
          roomId={roomId}
          myId={myId}
          userName={session?.user?.name || session?.user?.email || 'Guest'}
          onClose={() => setIsChatOpen(false)}
        />
      )}

      <div className={styles.activePlayerContainer}>
        {playerHighlighted && (
          <Player
            url={playerHighlighted.url}
            muted={playerHighlighted.muted}
            playing={playerHighlighted.playing}
            isActive
            userName={playerHighlighted.name}
          />
        )}
      </div>
      <div className={styles.inActivePlayerContainer}>
        {Object.keys(nonHighlightedPlayers).map((playerId) => {
          const { url, muted, playing, name } = nonHighlightedPlayers[playerId];
          return (
            <Player
              key={playerId}
              url={url}
              muted={muted}
              playing={playing}
              isActive={false}
              userName={name}
            />
          );
        })}
      </div>
      <CopySection roomId={roomId} />
      <Bottom
        muted={playerHighlighted?.muted}
        playing={playerHighlighted?.playing}
        toggleAudio={toggleAudio}
        toggleVideo={toggleVideo}
        leaveRoom={handleLeaveRoom}
        toggleChat={() => setIsChatOpen(!isChatOpen)}
        isChatOpen={isChatOpen}
      />
      {console.log("Room Render - playerHighlighted:", playerHighlighted)}

    </>
  );
};

export default Room;

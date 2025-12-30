import { Server } from "socket.io";

const SocketHandler = (req, res) => {
    console.log("called api")
    if (res.socket.server.io) {
        console.log("socket already running")
    } else {
        const io = new Server(res.socket.server)
        res.socket.server.io = io

        io.on('connection', (socket) => {
            console.log("server is connected")

            socket.on('join-room', (roomId, userId, userName) => {
                console.log(`a new user ${userId} (${userName}) joined room ${roomId}`)
                socket.join(roomId)
                socket.broadcast.to(roomId).emit('user-connected', userId, userName)
            })

            socket.on('user-toggle-audio', (userId, roomId) => {
                socket.join(roomId)
                socket.broadcast.to(roomId).emit('user-toggle-audio', userId)
            })

            socket.on('user-toggle-video', (userId, roomId) => {
                socket.join(roomId)
                socket.broadcast.to(roomId).emit('user-toggle-video', userId)
            })

            socket.on('user-leave', (userId, roomId) => {
                socket.join(roomId)
                socket.broadcast.to(roomId).emit('user-leave', userId)
            })

            socket.on('detection-alert', (data) => {
                console.log("Server received detection-alert:", data);
                if (!data) return;
                const { roomId, type, message, userId } = data;
                console.log(`Broadcasting to room ${roomId}`);
                socket.nsp.to(roomId).emit('detection-alert', { type, message, userId })
            })

            socket.on('chat-message', (data) => {
                const { roomId, message, userId, userName, time } = data;
                socket.broadcast.to(roomId).emit('chat-message', { message, userId, userName, time });
            })
        })
    }
    res.end();
}


export default SocketHandler;


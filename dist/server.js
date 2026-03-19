"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const http_1 = require("http");
const url_1 = require("url");
const next_1 = __importDefault(require("next"));
const socket_io_1 = require("socket.io");
const roomManager_1 = require("./lib/roomManager");
const dev = process.env.NODE_ENV !== 'production';
const app = (0, next_1.default)({ dev });
const handle = app.getRequestHandler();
const port = process.env.PORT || 3000;
const MAX_ROOM_PARTICIPANTS = 5;
// Track socket ID to room mapping for efficient cleanup
const socketToRoom = new Map();
app.prepare().then(() => {
    const httpServer = (0, http_1.createServer)((req, res) => {
        const parsedUrl = (0, url_1.parse)(req.url, true);
        handle(req, res, parsedUrl);
    });
    const io = new socket_io_1.Server(httpServer, {
        cors: {
            origin: '*',
            methods: ['GET', 'POST'],
        },
    });
    /**
     * Socket.IO Connection Handler
     */
    io.on('connection', (socket) => {
        console.log(`[${new Date().toISOString()}] User connected: ${socket.id}`);
        /**
         * Event: join-room
         * When a user joins a room, add them to room manager and notify others
         */
        socket.on('join-room', (payload) => {
            const { roomId } = payload;
            const currentPeerCount = roomManager_1.roomManager.getPeerCount(roomId);
            if (currentPeerCount >= MAX_ROOM_PARTICIPANTS) {
                socket.emit('room-full', {
                    roomId,
                    maxParticipants: MAX_ROOM_PARTICIPANTS,
                });
                return;
            }
            console.log(`[${new Date().toISOString()}] ${socket.id} joining room ${roomId}`);
            // Add peer to room
            roomManager_1.roomManager.addPeer(roomId, socket.id);
            socketToRoom.set(socket.id, roomId);
            // Join socket to socket.io room
            socket.join(roomId);
            // Get all existing peers in the room (excluding the new peer)
            const existingPeers = roomManager_1.roomManager.getPeersInRoom(roomId, socket.id);
            console.log(`[${new Date().toISOString()}] Room ${roomId} now has ${existingPeers.length} existing peers`);
            // Send existing peers to the new user
            socket.emit('peers-in-room', {
                peerId: socket.id,
                existingPeers,
            });
            // Notify all other peers in room of the new peer
            if (existingPeers.length > 0) {
                socket.to(roomId).emit('peer-joined', {
                    peerId: socket.id,
                    existingPeers: roomManager_1.roomManager.getPeersInRoom(roomId, socket.id),
                });
            }
        });
        /**
         * Event: offer
         * Route SDP offer from one peer to another
         */
        socket.on('offer', (payload) => {
            const { to, offer } = payload;
            console.log(`[${new Date().toISOString()}] Offer from ${socket.id} to ${to}`);
            io.to(to).emit('offer', {
                from: socket.id,
                to,
                offer,
            });
        });
        /**
         * Event: answer
         * Route SDP answer from one peer to another
         */
        socket.on('answer', (payload) => {
            const { to, answer } = payload;
            console.log(`[${new Date().toISOString()}] Answer from ${socket.id} to ${to}`);
            io.to(to).emit('answer', {
                from: socket.id,
                to,
                answer,
            });
        });
        /**
         * Event: ice-candidate
         * Route ICE candidate from one peer to another
         */
        socket.on('ice-candidate', (payload) => {
            const { to, candidate } = payload;
            io.to(to).emit('ice-candidate', {
                from: socket.id,
                to,
                candidate,
            });
        });
        /**
         * Event: send-message
         * Broadcast chat message to all peers in the room
         */
        socket.on('send-message', (payload) => {
            const roomId = socketToRoom.get(socket.id);
            if (!roomId) {
                console.error(`[${new Date().toISOString()}] No room found for socket ${socket.id}`);
                return;
            }
            console.log(`[${new Date().toISOString()}] Message from ${socket.id} in room ${roomId}: ${payload.text.substring(0, 50)}`);
            // Broadcast to all peers in the room (including sender)
            io.to(roomId).emit('receive-message', {
                senderId: socket.id,
                senderName: payload.senderName,
                text: payload.text,
                timestamp: Date.now(),
            });
        });
        /**
         * Event: media-state
         * Broadcast media state changes (mute/camera off) to all peers in room
         */
        socket.on('media-state', (payload) => {
            const roomId = socketToRoom.get(socket.id);
            if (!roomId)
                return;
            roomManager_1.roomManager.updatePeerState(roomId, socket.id, payload);
            io.to(roomId).emit('peer-media-state', {
                peerId: socket.id,
                isMuted: payload.isMuted,
                isCameraOff: payload.isCameraOff,
            });
        });
        /**
         * Event: disconnect
         * Clean up when a peer leaves
         */
        socket.on('disconnect', () => {
            const roomId = socketToRoom.get(socket.id);
            console.log(`[${new Date().toISOString()}] User disconnected: ${socket.id} from room ${roomId}`);
            if (roomId) {
                roomManager_1.roomManager.removePeer(roomId, socket.id);
                // Notify remaining peers in the room
                io.to(roomId).emit('peer-disconnected', {
                    peerId: socket.id,
                });
            }
            socketToRoom.delete(socket.id);
        });
        /**
         * Event: error
         * Handle socket errors
         */
        socket.on('error', (error) => {
            console.error(`[${new Date().toISOString()}] Socket error for ${socket.id}:`, error);
        });
    });
    httpServer.listen(port, () => {
        console.log(`[${new Date().toISOString()}] > Ready on http://localhost:${port}`);
        console.log(`[${new Date().toISOString()}] > WebSocket server running via Socket.IO`);
    });
    // Graceful shutdown
    process.on('SIGTERM', () => {
        console.log('SIGTERM received, shutting down gracefully');
        httpServer.close(() => {
            console.log('Server closed');
            process.exit(0);
        });
    });
});
//# sourceMappingURL=server.js.map
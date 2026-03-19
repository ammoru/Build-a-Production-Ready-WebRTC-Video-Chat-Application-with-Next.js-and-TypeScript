import { createServer } from 'http';
import { parse } from 'url';
import next from 'next';
import { Server as SocketIOServer } from 'socket.io';
import { roomManager } from './lib/roomManager';
import {
  JoinRoomPayload,
  OfferPayload,
  AnswerPayload,
  IceCandidatePayload,
  ChatMessagePayload,
  MediaStatePayload,
  PeerJoinedPayload,
  PeerDisconnectedPayload,
  RoomFullPayload,
} from './lib/types/index';

const dev = process.env.NODE_ENV !== 'production';
const app = next({ dev });
const handle = app.getRequestHandler();
const port = process.env.PORT || 3000;
const MAX_ROOM_PARTICIPANTS = 5;

// Track socket ID to room mapping for efficient cleanup
const socketToRoom = new Map<string, string>();

app.prepare().then(() => {
  const httpServer = createServer((req, res) => {
    const parsedUrl = parse(req.url!, true);
    handle(req, res, parsedUrl);
  });

  const io = new SocketIOServer(httpServer, {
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
    socket.on('join-room', (payload: JoinRoomPayload) => {
      const { roomId } = payload;

      const currentPeerCount = roomManager.getPeerCount(roomId);
      if (currentPeerCount >= MAX_ROOM_PARTICIPANTS) {
        socket.emit('room-full', {
          roomId,
          maxParticipants: MAX_ROOM_PARTICIPANTS,
        } as RoomFullPayload);
        return;
      }

      console.log(
        `[${new Date().toISOString()}] ${socket.id} joining room ${roomId}`
      );

      // Add peer to room
      roomManager.addPeer(roomId, socket.id);
      socketToRoom.set(socket.id, roomId);

      // Join socket to socket.io room
      socket.join(roomId);

      // Get all existing peers in the room (excluding the new peer)
      const existingPeers = roomManager.getPeersInRoom(roomId, socket.id);

      console.log(
        `[${new Date().toISOString()}] Room ${roomId} now has ${existingPeers.length} existing peers`
      );

      // Send existing peers to the new user
      socket.emit('peers-in-room', {
        peerId: socket.id,
        existingPeers,
      } as PeerJoinedPayload);

      // Notify all other peers in room of the new peer
      if (existingPeers.length > 0) {
        socket.to(roomId).emit('peer-joined', {
          peerId: socket.id,
          existingPeers: roomManager.getPeersInRoom(roomId, socket.id),
        } as PeerJoinedPayload);
      }
    });

    /**
     * Event: offer
     * Route SDP offer from one peer to another
     */
    socket.on('offer', (payload: OfferPayload) => {
      const { to, offer } = payload;
      console.log(
        `[${new Date().toISOString()}] Offer from ${socket.id} to ${to}`
      );

      io.to(to).emit('offer', {
        from: socket.id,
        to,
        offer,
      } as OfferPayload);
    });

    /**
     * Event: answer
     * Route SDP answer from one peer to another
     */
    socket.on('answer', (payload: AnswerPayload) => {
      const { to, answer } = payload;
      console.log(
        `[${new Date().toISOString()}] Answer from ${socket.id} to ${to}`
      );

      io.to(to).emit('answer', {
        from: socket.id,
        to,
        answer,
      } as AnswerPayload);
    });

    /**
     * Event: ice-candidate
     * Route ICE candidate from one peer to another
     */
    socket.on('ice-candidate', (payload: IceCandidatePayload) => {
      const { to, candidate } = payload;

      io.to(to).emit('ice-candidate', {
        from: socket.id,
        to,
        candidate,
      } as IceCandidatePayload);
    });

    /**
     * Event: send-message
     * Broadcast chat message to all peers in the room
     */
    socket.on('send-message', (payload: ChatMessagePayload) => {
      const roomId = socketToRoom.get(socket.id);

      if (!roomId) {
        console.error(
          `[${new Date().toISOString()}] No room found for socket ${socket.id}`
        );
        return;
      }

      console.log(
        `[${new Date().toISOString()}] Message from ${socket.id} in room ${roomId}: ${payload.text.substring(0, 50)}`
      );

      // Broadcast to all peers in the room (including sender)
      io.to(roomId).emit('receive-message', {
        senderId: socket.id,
        senderName: payload.senderName,
        text: payload.text,
        timestamp: Date.now(),
      } as ChatMessagePayload);
    });

    /**
     * Event: media-state
     * Broadcast media state changes (mute/camera off) to all peers in room
     */
    socket.on('media-state', (payload: MediaStatePayload) => {
      const roomId = socketToRoom.get(socket.id);

      if (!roomId) return;

      roomManager.updatePeerState(roomId, socket.id, payload);

      io.to(roomId).emit('peer-media-state', {
        peerId: socket.id,
        isMuted: payload.isMuted,
        isCameraOff: payload.isCameraOff,
      } as MediaStatePayload);
    });

    /**
     * Event: disconnect
     * Clean up when a peer leaves
     */
    socket.on('disconnect', () => {
      const roomId = socketToRoom.get(socket.id);

      console.log(
        `[${new Date().toISOString()}] User disconnected: ${socket.id} from room ${roomId}`
      );

      if (roomId) {
        roomManager.removePeer(roomId, socket.id);

        // Notify remaining peers in the room
        io.to(roomId).emit('peer-disconnected', {
          peerId: socket.id,
        } as PeerDisconnectedPayload);
      }

      socketToRoom.delete(socket.id);
    });

    /**
     * Event: error
     * Handle socket errors
     */
    socket.on('error', (error) => {
      console.error(
        `[${new Date().toISOString()}] Socket error for ${socket.id}:`,
        error
      );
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

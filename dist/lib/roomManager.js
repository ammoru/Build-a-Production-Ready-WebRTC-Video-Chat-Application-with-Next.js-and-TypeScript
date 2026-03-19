"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.roomManager = void 0;
/**
 * Room Manager - Tracks active rooms and participants
 */
class RoomManager {
    constructor() {
        this.rooms = new Map();
    }
    /**
     * Create or get a room
     */
    addRoom(roomId) {
        if (!this.rooms.has(roomId)) {
            this.rooms.set(roomId, {
                roomId,
                participants: new Map(),
                createdAt: Date.now(),
            });
        }
        return this.rooms.get(roomId);
    }
    /**
     * Remove a room
     */
    removeRoom(roomId) {
        this.rooms.delete(roomId);
    }
    /**
     * Get a room
     */
    getRoom(roomId) {
        return this.rooms.get(roomId);
    }
    /**
     * Add a peer to a room
     */
    addPeer(roomId, socketId) {
        let room = this.getRoom(roomId);
        if (!room) {
            room = this.addRoom(roomId);
        }
        const participant = {
            socketId,
            joinedAt: Date.now(),
            isMuted: false,
            isCameraOff: false,
        };
        room.participants.set(socketId, participant);
        return participant;
    }
    /**
     * Remove a peer from a room
     */
    removePeer(roomId, socketId) {
        const room = this.getRoom(roomId);
        if (room) {
            room.participants.delete(socketId);
            // Clean up empty rooms
            if (room.participants.size === 0) {
                this.removeRoom(roomId);
            }
        }
    }
    /**
     * Get all peers in a room (excluding the requestor)
     */
    getPeersInRoom(roomId, excludeSocketId) {
        const room = this.getRoom(roomId);
        if (!room)
            return [];
        return Array.from(room.participants.keys()).filter((socketId) => socketId !== excludeSocketId);
    }
    /**
     * Get peer count in a room
     */
    getPeerCount(roomId) {
        const room = this.getRoom(roomId);
        return room ? room.participants.size : 0;
    }
    /**
     * Update peer media state
     */
    updatePeerState(roomId, socketId, state) {
        const room = this.getRoom(roomId);
        if (room) {
            const peer = room.participants.get(socketId);
            if (peer) {
                if (state.isMuted !== undefined)
                    peer.isMuted = state.isMuted;
                if (state.isCameraOff !== undefined)
                    peer.isCameraOff = state.isCameraOff;
            }
        }
    }
    /**
     * Check if a peer is in a room
     */
    isPeerInRoom(roomId, socketId) {
        const room = this.getRoom(roomId);
        return room ? room.participants.has(socketId) : false;
    }
    /**
     * Get all active rooms
     */
    getAllRooms() {
        return Array.from(this.rooms.values());
    }
}
// Export singleton instance
exports.roomManager = new RoomManager();
exports.default = RoomManager;
//# sourceMappingURL=roomManager.js.map
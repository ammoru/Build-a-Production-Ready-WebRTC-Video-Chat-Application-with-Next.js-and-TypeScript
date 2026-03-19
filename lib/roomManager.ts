import { Room, RoomParticipant } from './types/index';

/**
 * Room Manager - Tracks active rooms and participants
 */
class RoomManager {
  private rooms: Map<string, Room> = new Map();

  /**
   * Create or get a room
   */
  addRoom(roomId: string): Room {
    if (!this.rooms.has(roomId)) {
      this.rooms.set(roomId, {
        roomId,
        participants: new Map(),
        createdAt: Date.now(),
      });
    }
    return this.rooms.get(roomId)!;
  }

  /**
   * Remove a room
   */
  removeRoom(roomId: string): void {
    this.rooms.delete(roomId);
  }

  /**
   * Get a room
   */
  getRoom(roomId: string): Room | undefined {
    return this.rooms.get(roomId);
  }

  /**
   * Add a peer to a room
   */
  addPeer(roomId: string, socketId: string): RoomParticipant {
    let room = this.getRoom(roomId);
    if (!room) {
      room = this.addRoom(roomId);
    }

    const participant: RoomParticipant = {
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
  removePeer(roomId: string, socketId: string): void {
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
  getPeersInRoom(roomId: string, excludeSocketId?: string): string[] {
    const room = this.getRoom(roomId);
    if (!room) return [];

    return Array.from(room.participants.keys()).filter(
      (socketId) => socketId !== excludeSocketId
    );
  }

  /**
   * Get peer count in a room
   */
  getPeerCount(roomId: string): number {
    const room = this.getRoom(roomId);
    return room ? room.participants.size : 0;
  }

  /**
   * Update peer media state
   */
  updatePeerState(
    roomId: string,
    socketId: string,
    state: { isMuted?: boolean; isCameraOff?: boolean }
  ): void {
    const room = this.getRoom(roomId);
    if (room) {
      const peer = room.participants.get(socketId);
      if (peer) {
        if (state.isMuted !== undefined) peer.isMuted = state.isMuted;
        if (state.isCameraOff !== undefined) peer.isCameraOff = state.isCameraOff;
      }
    }
  }

  /**
   * Check if a peer is in a room
   */
  isPeerInRoom(roomId: string, socketId: string): boolean {
    const room = this.getRoom(roomId);
    return room ? room.participants.has(socketId) : false;
  }

  /**
   * Get all active rooms
   */
  getAllRooms(): Room[] {
    return Array.from(this.rooms.values());
  }
}

// Export singleton instance
export const roomManager = new RoomManager();
export default RoomManager;

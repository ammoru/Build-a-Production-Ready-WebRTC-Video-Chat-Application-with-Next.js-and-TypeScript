import { Room, RoomParticipant } from './types/index';
/**
 * Room Manager - Tracks active rooms and participants
 */
declare class RoomManager {
    private rooms;
    /**
     * Create or get a room
     */
    addRoom(roomId: string): Room;
    /**
     * Remove a room
     */
    removeRoom(roomId: string): void;
    /**
     * Get a room
     */
    getRoom(roomId: string): Room | undefined;
    /**
     * Add a peer to a room
     */
    addPeer(roomId: string, socketId: string): RoomParticipant;
    /**
     * Remove a peer from a room
     */
    removePeer(roomId: string, socketId: string): void;
    /**
     * Get all peers in a room (excluding the requestor)
     */
    getPeersInRoom(roomId: string, excludeSocketId?: string): string[];
    /**
     * Get peer count in a room
     */
    getPeerCount(roomId: string): number;
    /**
     * Update peer media state
     */
    updatePeerState(roomId: string, socketId: string, state: {
        isMuted?: boolean;
        isCameraOff?: boolean;
    }): void;
    /**
     * Check if a peer is in a room
     */
    isPeerInRoom(roomId: string, socketId: string): boolean;
    /**
     * Get all active rooms
     */
    getAllRooms(): Room[];
}
export declare const roomManager: RoomManager;
export default RoomManager;
//# sourceMappingURL=roomManager.d.ts.map
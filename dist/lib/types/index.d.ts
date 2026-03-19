/**
 * Shared TypeScript types for WebRTC signaling
 */
export interface RoomParticipant {
    socketId: string;
    joinedAt: number;
    isMuted?: boolean;
    isCameraOff?: boolean;
}
export interface Room {
    roomId: string;
    participants: Map<string, RoomParticipant>;
    createdAt: number;
}
export interface JoinRoomPayload {
    roomId: string;
}
export interface OfferPayload {
    from: string;
    to: string;
    offer: unknown;
}
export interface AnswerPayload {
    from: string;
    to: string;
    answer: unknown;
}
export interface IceCandidatePayload {
    from: string;
    to: string;
    candidate: unknown;
}
export interface ChatMessagePayload {
    senderId: string;
    senderName: string;
    text: string;
    timestamp: number;
}
export interface MediaStatePayload {
    peerId: string;
    isMuted?: boolean;
    isCameraOff?: boolean;
}
export interface PeerJoinedPayload {
    peerId: string;
    existingPeers: string[];
}
export interface PeerDisconnectedPayload {
    peerId: string;
}
export interface RoomFullPayload {
    roomId: string;
    maxParticipants: number;
}
//# sourceMappingURL=index.d.ts.map
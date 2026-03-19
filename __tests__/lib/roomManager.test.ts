import RoomManager from '@/lib/roomManager';

describe('RoomManager', () => {
  let roomManager: RoomManager;

  beforeEach(() => {
    roomManager = new RoomManager();
  });

  test('should create a new room', () => {
    const roomId = 'room-123';
    const room = roomManager.addRoom(roomId);

    expect(room.roomId).toBe(roomId);
    expect(room.participants.size).toBe(0);
  });

  test('should add a peer to a room', () => {
    const roomId = 'room-123';
    const socketId = 'socket-456';

    roomManager.addRoom(roomId);
    const peer = roomManager.addPeer(roomId, socketId);

    expect(peer.socketId).toBe(socketId);

    const room = roomManager.getRoom(roomId);
    expect(room?.participants.size).toBe(1);
  });

  test('should get peers in room (excluding self)', () => {
    const roomId = 'room-123';

    roomManager.addRoom(roomId);
    roomManager.addPeer(roomId, 'peer-1');
    roomManager.addPeer(roomId, 'peer-2');
    roomManager.addPeer(roomId, 'peer-3');

    const peers = roomManager.getPeersInRoom(roomId, 'peer-1');

    expect(peers).toHaveLength(2);
    expect(peers).toContain('peer-2');
    expect(peers).toContain('peer-3');
    expect(peers).not.toContain('peer-1');
  });

  test('should remove a peer from room', () => {
    const roomId = 'room-123';

    roomManager.addRoom(roomId);
    roomManager.addPeer(roomId, 'peer-1');
    roomManager.addPeer(roomId, 'peer-2');

    expect(roomManager.getPeerCount(roomId)).toBe(2);

    roomManager.removePeer(roomId, 'peer-1');

    expect(roomManager.getPeerCount(roomId)).toBe(1);
  });

  test('should clean up empty rooms', () => {
    const roomId = 'room-123';

    roomManager.addRoom(roomId);
    roomManager.addPeer(roomId, 'peer-1');

    expect(roomManager.getRoom(roomId)).toBeDefined();

    roomManager.removePeer(roomId, 'peer-1');

    // Room should be deleted when last peer leaves
    expect(roomManager.getRoom(roomId)).toBeUndefined();
  });

  test('should check if peer is in room', () => {
    const roomId = 'room-123';
    const socketId = 'peer-1';

    roomManager.addRoom(roomId);
    roomManager.addPeer(roomId, socketId);

    expect(roomManager.isPeerInRoom(roomId, socketId)).toBe(true);
    expect(roomManager.isPeerInRoom(roomId, 'non-existent')).toBe(false);
  });

  test('should update peer media state', () => {
    const roomId = 'room-123';
    const socketId = 'peer-1';

    roomManager.addRoom(roomId);
    roomManager.addPeer(roomId, socketId);

    roomManager.updatePeerState(roomId, socketId, { isMuted: true });

    const room = roomManager.getRoom(roomId);
    const peer = room?.participants.get(socketId);

    expect(peer?.isMuted).toBe(true);
  });
});

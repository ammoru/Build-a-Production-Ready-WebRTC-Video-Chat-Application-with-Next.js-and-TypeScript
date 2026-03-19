# WebRTC Video Chat Application

A production-ready, multi-peer WebRTC video chat application built with Next.js, TypeScript, and Socket.IO. Supports up to 4 participants in a mesh topology with real-time messaging.

## Features

✨ **Core Features**
- 🎥 Crystal-clear video and audio streams
- 💬 Real-time text messaging
- 👥 Support for up to 4 participants in mesh topology
- 🔐 No registration required - join with a room ID
- 📱 Responsive UI built with Tailwind CSS
- 🚀 Fully containerized with Docker

🔧 **Technical Features**
- TypeScript with strict type checking
- Custom WebSocket signaling server via Socket.IO
- WebRTC with STUN server (NAT traversal)
- Zustand for state management
- React hooks for clean component logic
- Next.js 14+ with App Router

## Quick Start

### Local Development

```bash
# Install dependencies
npm install

# Create environment file
cp .env.example .env.local

# Start development server
npm run dev
```

Navigate to `http://localhost:3000`

### Docker Deployment

```bash
# Build and run
docker-compose up --build -d

# Check health
curl http://localhost:3000/api/health
```

## Architecture Overview

The application uses a **mesh topology** where every participant establishes direct P2P connections with all other participants:

```
Signaling (WebSocket/Socket.IO)      P2P Connections (WebRTC)
┌────────────────────────────┐       ┌──────────────────────┐
│         Server             │       │   Direct P2P Flow    │
│  • Room Management         │       │  - Video/Audio       │
│  • Signaling Messages      │◄──────┤  - No server relay   │
│  • Chat Routing            │       │  - Low latency       │
└────────────────────────────┘       └──────────────────────┘
```

## Core Components

### Backend (`server.ts`)
- HTTP + Socket.IO server
- Room manager for participant tracking
- Signaling event handlers (offer/answer/ICE)
- Chat message broadcasting

### Frontend (`app/room/[roomId]`)
- Main orchestrator component
- Coordinates WebRTC peer connections
- Handles media streams and UI updates
- Integrates with Zustand stores

### Hooks
- `useSignaling`: WebSocket connection lifecycle
- `useUserMedia`: Camera/microphone stream management  
- `useWebRTC`: Peer connection and negotiation

### State Management (Zustand)
- Peerstore: Peer list and metadata
- MediaStore: Local/remote streams
- ConnectionStore: Overall connection status
- ChatStore: Chat messages

## Project Structure

```
├── app/                     # Next.js App Router
│   ├── api/health/         # Health check endpoint
│   ├── room/[roomId]/      # Main video room
│   ├── page.tsx            # Home page
│   └── globals.css         # Styles
├── components/             # React components  
├── hooks/                  # Custom React hooks
├── lib/                    # Utilities & config
├── store/                  # Zustand stores
├── server.ts              # Custom Node server
├── Dockerfile             # Docker image
└── docker-compose.yml     # Docker Compose config
```

## Usage

1. **Create a Room**: Click "Start New Call" to get a unique room ID
2. **Share the ID**: Share the room ID with participants
3. **Join**: Enter the room ID and click "Join Call"
4. **Control Media**: Use buttons to mute mic, toggle camera, end call
5. **Chat**: Type and send messages in the chat panel

## Testing Peer-to-Peer Connections

### 2-Peer Call (Recommended Starting Point)
```bash
1. npm run dev
2. Open http://localhost:3000 in two browsers (A and B)
3. Browser A: Click "Start New Call", copy the room ID
4. Browser B: Paste room ID and click "Join Call"
5. Both should see each other's video
```

### Multi-Peer Call (Testing 4-Peer Mesh)
```bash
1. Follow 2-peer setup above
2. Open the same room ID in 2 additional browsers (C and D)
3. Each browser should display 3 remote videos (mesh topology)
4. Total: 6 connections (3 per peer: A↔B, A↔C, A↔D, B↔C, B↔D, C↔D)
```

### Graceful Disconnection Test
```bash
1. Establish a 3-peer call
2. Close one browser tab
3. Remaining peers should see video from closed peer disappear
4. No errors in console
```

## Core Requirements Verification

All 12 core requirements are implemented:

| # | Requirement | Implementation | Test Command |
|---|-------------|-----------------|--------------|
| 1 | Docker containerization | Dockerfile + docker-compose.yml | `docker-compose up --build -d` |
| 2 | .env.example | Environment variables | `cat .env.example` |
| 3 | WebSocket connection | Socket.IO signaling | Monitor Network tab (WS) |
| 4 | Local video & join event | useUserMedia + signaling | Check `[data-test-id="local-video"]` |
| 5 | Two-peer WebRTC | Offer/answer negotiation | Open room in 2 windows |
| 6 | Mute microphone | Audio track manipulation | Click mute button |
| 7 | Toggle camera | Video track manipulation | Click camera button |
| 8 | Hangup & cleanup | Connection closing | Click end call button |
| 9 | Connection status | Status indicator states | Check status badges |
| 10 | 4-peer mesh topology | Multi-peer connections | Open room in 4 windows |
| 11 | Graceful disconnect | Peer cleanup | Close peer's browser tab |
| 12 | Chat feature | Message routing & display | Send message in chat panel |

## Environment Configuration

Create `.env.local` (or use `.env.example` defaults):

```bash
PORT=3000
NODE_ENV=development
NEXT_PUBLIC_STUN_SERVER=stun:stun.l.google.com:19302
```

## Development Commands

```bash
# Start dev server
npm run dev

# Build for production
npm run build

# Run production server
npm start

# Run tests
npm run test

# Type checking
npx tsc --noEmit

# Linting
npm run lint
```

## Docker Commands

```bash
# Build and start all services
docker-compose up --build

# Run in background
docker-compose up --build -d

# View logs
docker-compose logs -f webrtc-app

# Stop all services
docker-compose down

# Remove volumes
docker-compose down -v
```

## Browser Support

- ✅ Chrome/Chromium 60+
- ✅ Firefox 55+
- ✅ Safari 14.1+
- ✅ Edge 79+

**Note**: Media access (camera/mic) requires HTTPS or localhost

## Troubleshooting

### Camera Permission Denied
- Check browser privacy settings
- Ensure site is HTTPS (or localhost for testing)
- Verify physical camera hardware works

### WebRTC Connection Failed
- Check STUN server accessibility: `ping stun.l.google.com`
- Try alternate STUN server in `.env`
- Check firewall/NAT rules
- Use chrome://webrtc-internals for detailed diagnostics

### Video Not Appearing on Remote Peer
- Verify WebSocket shows `offer` → `answer` → `ice-candidate` flow
- Check browser console for errors
- Ensure camera permission was granted
- Try refreshing the page

### Docker Build Failures
- Clear Docker cache: `docker system prune`
- Ensure Node 18+ installed: `node --version`
- Check disk space and memory availability

## Performance Notes

### Bandwidth
- Single stream: 500 KB/s - 2.5 MB/s (video + audio)
- 4-peer call: ~3-15 MB/s depending on settings

### CPU Usage
- 2-peer: 10-20% CPU
- 4-peer mesh: 25-40% CPU (each client manages 3 streams)

### Network Requirements
- **Minimum**: 500 KB/s upload, 1 MB/s download
- **Recommended**: 2 MB/s upload, 5 MB/s download (for 4-peer 720p)

## Limitations & Future Work

### Current Limitations
- Maximum 4 participants (mesh topology scalability)
- No recording built-in
- No screen sharing
- No end-to-end encryption beyond WebRTC default

### Future Enhancements
- [ ] SFU mode for larger groups
- [ ] Screen sharing
- [ ] Call recording
- [ ] Mobile app
- [ ] User authentication
- [ ] Call scheduling

## Security Considerations

- WebRTC uses DTLS-SRTP (encrypted by default)
- Signaling via WebSocket (use WSS in production)
- Add authentication/authorization in production
- Use HTTPS for all deployment
- Consider self-hosted STUN/TURN servers

## FAQ

**Q: How is video data transferred?**
A: Directly between peers via WebRTC. The server only routes signaling messages.

**Q: Can I add more than 4 participants?**
A: For 5+ participants, upgrade to an SFU (Selective Forwarding Unit) architecture.

**Q: Is my video recorded?**
A: No, this app doesn't record. Recording must be implemented client-side if needed.

**Q: Why do I need a STUN server?**
A: To discover your public IP and port for machines behind NAT/firewalls.

**Q: Does it work on 4G/mobile?**
A: WebRTC works on mobile browsers but UI is optimized for desktop.

## License

Open source - MIT License

## Contributors

Built with ❤️ using WebRTC and Next.js

---

For more detailed information, see the [documentation](./docs) or check the [troubleshooting guide](./TROUBLESHOOTING.md).

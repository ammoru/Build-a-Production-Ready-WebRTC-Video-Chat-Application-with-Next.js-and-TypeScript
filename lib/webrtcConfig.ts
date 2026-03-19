/**
 * WebRTC Configuration
 */

export const getIceServers = (
  stunServer: string = process.env.NEXT_PUBLIC_STUN_SERVER || 'stun:stun.l.google.com:19302'
) => {
  return [
    {
      urls: [stunServer],
    },
  ];
};

export const rtcPeerConnectionConfig: RTCConfiguration = {
  iceServers: getIceServers(),
  iceTransportPolicy: 'all',
};

export const rtcOfferOptions: RTCOfferOptions = {
  offerToReceiveAudio: true,
  offerToReceiveVideo: true,
};

export const getUserMediaConstraints: MediaStreamConstraints = {
  audio: {
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true,
  },
  video: {
    width: { ideal: 1280 },
    height: { ideal: 720 },
    facingMode: 'user',
  },
};

export default {
  iceServers: getIceServers(),
  rtcPeerConnectionConfig,
  rtcOfferOptions,
  getUserMediaConstraints,
};

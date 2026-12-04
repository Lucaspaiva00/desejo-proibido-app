export function createCallMedia() {
  return {
    capture: () => {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Use HTTPS e permita câmera e microfone para ligar.');
      return navigator.mediaDevices.getUserMedia({ audio: true, video: { facingMode: 'user', width: 640, height: 480, frameRate: 24 } });
    },
    peer: (iceServers: RTCIceServer[]) => new RTCPeerConnection({ iceServers }),
    description: (sdp: RTCSessionDescriptionInit) => sdp,
    candidate: (candidate: RTCIceCandidateInit) => candidate,
    remote: (event: RTCTrackEvent) => event.streams?.[0] || new MediaStream([event.track]),
  };
}

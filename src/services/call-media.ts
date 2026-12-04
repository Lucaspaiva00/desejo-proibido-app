import { mediaDevices, RTCPeerConnection, RTCIceCandidate, RTCSessionDescription, MediaStream } from 'react-native-webrtc';
export function createCallMedia() {
  return {
    capture: () => mediaDevices.getUserMedia({ audio: true, video: { facingMode: 'user', width: 640, height: 480, frameRate: 24 } }),
    peer: (iceServers: any[]) => new RTCPeerConnection({ iceServers }),
    description: (sdp: any) => new RTCSessionDescription(sdp),
    candidate: (candidate: any) => new RTCIceCandidate(candidate),
    remote: (event: any) => event.streams?.[0] || new MediaStream([event.track]),
  };
}

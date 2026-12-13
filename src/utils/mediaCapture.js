export function requestCapture() {
  return navigator.mediaDevices.getUserMedia({
    video: { width: { ideal: 1920 }, height: { ideal: 1080 }, aspectRatio: { ideal: 16 / 9 } },
    audio: true,
  });
}

export function createRecorder(stream) {
  const type = ['video/mp4', 'video/webm;codecs=vp8,opus', 'video/webm'].find((format) =>
    MediaRecorder.isTypeSupported(format)
  );
  return type ? new MediaRecorder(stream, { mimeType: type }) : new MediaRecorder(stream);
}

import { FilesetResolver, ImageSegmenter } from '@mediapipe/tasks-vision';
import simdLoader from '../../node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal.js?url';
import simdBinary from '../../node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal.wasm?url';
import basicLoader from '../../node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_nosimd_internal.js?url';
import basicBinary from '../../node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_nosimd_internal.wasm?url';

const colors = {
  cream: ['#f7e8d8', '#cb8a67'],
  dusk: ['#40384f', '#967b9d'],
  sage: ['#274b42', '#a4bb91'],
};

export async function startVirtualBackground(video, canvas, background, signal, onReady, onError) {
  if (!canvas.captureStream) throw new Error('Canvas recording unavailable');
  const simd = await FilesetResolver.isSimdSupported();
  const segmenter = await ImageSegmenter.createFromOptions(
    { wasmLoaderPath: simd ? simdLoader : basicLoader, wasmBinaryPath: simd ? simdBinary : basicBinary },
    {
      baseOptions: { modelAssetPath: `${import.meta.env.BASE_URL}models/selfie_segmenter.tflite` },
      runningMode: 'VIDEO',
      outputConfidenceMasks: true,
      outputCategoryMask: false,
    }
  );
  if (signal.aborted) {
    segmenter.close();
    return;
  }

  const output = canvas.getContext('2d');
  const mask = document.createElement('canvas');
  const maskContext = mask.getContext('2d');
  let maskPixels;
  let frame;
  let lastFrame = -1;
  let ready = false;
  let closed = false;
  const stop = () => {
    if (closed) return;
    closed = true;
    cancelAnimationFrame(frame);
    segmenter.close();
  };
  signal.addEventListener('abort', stop, { once: true });

  function render(time) {
    if (closed) return;
    try {
      if (video.readyState >= 2 && video.currentTime !== lastFrame) {
        lastFrame = video.currentTime;
        const scale = Math.min(1, 960 / Math.max(video.videoWidth, video.videoHeight));
        const width = Math.round(video.videoWidth * scale);
        const height = Math.round(video.videoHeight * scale);
        if (canvas.width !== width || canvas.height !== height) {
          canvas.width = width;
          canvas.height = height;
        }
        segmenter.segmentForVideo(video, time, ({ confidenceMasks }) => {
          const person = confidenceMasks.at(-1);
          if (mask.width !== person.width || mask.height !== person.height || !maskPixels) {
            mask.width = person.width;
            mask.height = person.height;
            maskPixels = maskContext.createImageData(mask.width, mask.height);
          }
          const confidence = person.getAsFloat32Array();
          for (let i = 0; i < confidence.length; i++) {
            maskPixels.data[i * 4 + 3] = 255 * Math.max(0, Math.min(1, (confidence[i] - 0.25) / 0.55));
          }
          maskContext.putImageData(maskPixels, 0, 0);
          output.clearRect(0, 0, width, height);
          output.drawImage(mask, 0, 0, width, height);
          output.globalCompositeOperation = 'source-in';
          output.drawImage(video, 0, 0, width, height);
          output.globalCompositeOperation = 'destination-over';
          if (background === 'blur') {
            output.filter = 'blur(16px)';
            output.drawImage(video, -24, -24, width + 48, height + 48);
            output.filter = 'none';
          } else {
            const gradient = output.createLinearGradient(0, 0, width, height);
            colors[background].forEach((color, index) => gradient.addColorStop(index, color));
            output.fillStyle = gradient;
            output.fillRect(0, 0, width, height);
          }
          output.globalCompositeOperation = 'source-over';
        });
        if (!ready) {
          ready = true;
          onReady();
        }
      }
      frame = requestAnimationFrame(render);
    } catch {
      stop();
      onError();
    }
  }
  frame = requestAnimationFrame(render);
}

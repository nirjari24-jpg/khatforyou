import { GIFEncoder, quantize, applyPalette } from 'gifenc';
import { toCanvas } from 'html-to-image';

/**
 * Check browser support for video formats
 */
export const getSupportedVideoMimeType = () => {
  if (typeof window === 'undefined' || !window.MediaRecorder) {
    return null;
  }

  const candidateTypes = [
    'video/mp4;codecs=avc1',
    'video/mp4',
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm'
  ];

  for (const t of candidateTypes) {
    try {
      if (window.MediaRecorder && window.MediaRecorder.isTypeSupported(t)) {
        return t;
      }
    } catch (e) {
      // Continue to next candidate
    }
  }

  return 'video/webm';
};

/**
 * Triggers browser download of a Blob
 */
export const downloadBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.style.display = 'none';
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 2000);
};

/**
 * Capture a series of frames from a DOM container element
 * using stepped deterministic time updates.
 */
export const captureElementFrame = async (element, options = {}) => {
  if (!element) throw new Error('Target element not found for export');
  
  const canvas = await toCanvas(element, {
    pixelRatio: options.pixelRatio || 1.5,
    cacheBust: true,
    backgroundColor: '#fffdf9',
    ...options
  });
  return canvas;
};

/**
 * Encode an array of Canvas frame snapshots into an animated GIF Blob
 */
export const encodeCanvasesToGIF = async (canvases, { fps = 15, onProgress = null } = {}) => {
  if (!canvases || canvases.length === 0) {
    throw new Error('No frames provided for GIF encoding');
  }

  const first = canvases[0];
  const width = first.width;
  const height = first.height;
  const delayMs = Math.round(1000 / fps);

  const gif = GIFEncoder();

  for (let i = 0; i < canvases.length; i++) {
    const canvas = canvases[i];
    const ctx = canvas.getContext('2d');
    const imageData = ctx.getImageData(0, 0, width, height);
    const { data } = imageData;

    // Fast 256-color palette quantization
    const palette = quantize(data, 256);
    const index = applyPalette(data, palette);

    gif.writeFrame(index, width, height, {
      palette,
      delay: delayMs
    });

    if (onProgress) {
      onProgress({
        phase: 'encoding_gif',
        current: i + 1,
        total: canvases.length,
        percentage: Math.round(((i + 1) / canvases.length) * 100)
      });
    }

    // Give browser UI a breath between frames
    if (i % 3 === 0) {
      await new Promise((r) => setTimeout(r, 10));
    }
  }

  gif.finish();
  const bytes = gif.bytes();
  return new Blob([bytes], { type: 'image/gif' });
};

/**
 * Record an array of Canvas frames into an MP4/WebM Video Blob
 * using browser MediaRecorder and Canvas captureStream.
 */
export const encodeCanvasesToVideo = async (canvases, { fps = 25, onProgress = null } = {}) => {
  if (!canvases || canvases.length === 0) {
    throw new Error('No frames provided for Video encoding');
  }

  const mimeType = getSupportedVideoMimeType() || 'video/webm';
  const isMp4 = mimeType.includes('mp4');
  const ext = isMp4 ? 'mp4' : 'webm';

  const first = canvases[0];
  const width = first.width;
  const height = first.height;

  // Master replay canvas for stream capture
  const replayCanvas = document.createElement('canvas');
  replayCanvas.width = width;
  replayCanvas.height = height;
  const ctx = replayCanvas.getContext('2d');

  // Draw initial frame
  ctx.drawImage(first, 0, 0);

  const stream = replayCanvas.captureStream(fps);
  const chunks = [];

  const RecorderClass = (typeof window !== 'undefined' ? window.MediaRecorder : null) || globalThis.MediaRecorder;
  const recorder = new RecorderClass(stream, {
    mimeType,
    videoBitsPerSecond: 4000000
  });

  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) {
      chunks.push(e.data);
    }
  };

  const recordingPromise = new Promise((resolve, reject) => {
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: mimeType });
      resolve({ blob, mimeType, ext });
    };
    recorder.onerror = (err) => reject(err);
  });

  recorder.start();

  const frameIntervalMs = 1000 / fps;

  // Stream each captured frame in sequence into the recording canvas
  for (let i = 0; i < canvases.length; i++) {
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(canvases[i], 0, 0);

    if (onProgress) {
      onProgress({
        phase: 'encoding_video',
        current: i + 1,
        total: canvases.length,
        percentage: Math.round(((i + 1) / canvases.length) * 100)
      });
    }

    await new Promise((r) => setTimeout(r, frameIntervalMs));
  }

  // Allow extra buffer for recorder to flush final frames
  await new Promise((r) => setTimeout(r, 250));
  recorder.stop();

  return await recordingPromise;
};

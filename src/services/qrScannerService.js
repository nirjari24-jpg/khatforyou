import jsQR from 'jsqr';

/**
 * Robust Client-Side QR Scanner for Mobile Screenshots and Photos
 * Solves the issue where full-frame jsQR binarization fails on tall mobile screenshots
 * (like Google Pay 9:16 screenshots) by performing targeted multi-window scanning.
 */
export function scanQrCodeFromImageData(imageData, width, height) {
  if (!imageData || !width || !height) return null;

  // 1. Try full frame
  let result = jsQR(imageData, width, height, { inversionAttempts: 'attemptBoth' });
  if (result && result.data) {
    return parseUpiPayload(result.data);
  }

  // 2. Multi-window targeted scanning for mobile screenshots
  const candidateWindows = [
    { x: 0, y: Math.floor(height * 0.1), width, height: Math.floor(width * 1.1) },
    { x: 0, y: Math.floor(height * 0.15), width, height: Math.floor(width * 1.0) },
    { x: 0, y: Math.floor(height * 0.2), width, height: Math.floor(width * 0.9) },
    { x: Math.floor(width * 0.05), y: Math.floor(height * 0.18), width: Math.floor(width * 0.9), height: Math.floor(width * 0.9) },
    { x: Math.floor(width * 0.05), y: Math.floor(height * 0.22), width: Math.floor(width * 0.88), height: Math.floor(width * 0.88) }
  ];

  for (const win of candidateWindows) {
    if (win.y + win.height > height || win.x + win.width > width) continue;

    const sub = new Uint8ClampedArray(win.width * win.height * 4);
    for (let r = 0; r < win.height; r++) {
      const srcOffset = ((win.y + r) * width + win.x) * 4;
      const dstOffset = r * win.width * 4;
      sub.set(imageData.subarray(srcOffset, srcOffset + win.width * 4), dstOffset);
    }

    result = jsQR(sub, win.width, win.height, { inversionAttempts: 'attemptBoth' });
    if (result && result.data) {
      return parseUpiPayload(result.data);
    }
  }

  return null;
}

/**
 * Scan QR code from an HTMLImageElement or Canvas in browser
 */
export async function scanQrFromImageElement(imgElement) {
  return new Promise((resolve) => {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = imgElement.naturalWidth || imgElement.width;
      canvas.height = imgElement.naturalHeight || imgElement.height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(imgElement, 0, 0);

      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const res = scanQrCodeFromImageData(imgData.data, canvas.width, canvas.height);
      resolve(res);
    } catch (err) {
      console.warn('Canvas scan failed:', err);
      resolve(null);
    }
  });
}

function parseUpiPayload(rawString) {
  if (!rawString || typeof rawString !== 'string') return null;

  try {
    const url = new URL(rawString.trim());
    const pa = url.searchParams.get('pa') || '';
    const pn = url.searchParams.get('pn') || '';

    return {
      success: true,
      rawPayload: rawString.trim(),
      upiId: pa.trim(),
      payeeName: pn.trim()
    };
  } catch {
    const paMatch = rawString.match(/[?&]pa=([^&]+)/);
    const pnMatch = rawString.match(/[?&]pn=([^&]+)/);

    return {
      success: true,
      rawPayload: rawString.trim(),
      upiId: paMatch ? decodeURIComponent(paMatch[1]) : '',
      payeeName: pnMatch ? decodeURIComponent(pnMatch[1]) : ''
    };
  }
}

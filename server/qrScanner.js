import fs from 'fs';
import path from 'path';
import jpeg from 'jpeg-js';
import jsQR from 'jsqr';

let cachedQrData = null;

/**
 * Robust multi-window QR code scanner for mobile screenshots and photos
 * Handles non-square aspect ratios (e.g. 460x1024 tall screenshots)
 * where full-frame global binarization fails.
 */
export function scanQrCodeFromBuffer(jpegBuffer) {
  try {
    const decodedJpeg = jpeg.decode(jpegBuffer, { useTArray: true });
    const { width, height, data } = decodedJpeg;

    // 1. Attempt full-frame decode
    let result = jsQR(data, width, height, { inversionAttempts: 'attemptBoth' });
    if (result && result.data) {
      return parseUpiPayload(result.data);
    }

    // 2. Multi-window targeted scanning for tall mobile screenshots
    // In GPay / PhonePe / Paytm screenshots, the QR card is horizontally centered
    // and located in the upper-middle region (between 10% and 75% height)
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
        sub.set(data.subarray(srcOffset, srcOffset + win.width * 4), dstOffset);
      }

      result = jsQR(sub, win.width, win.height, { inversionAttempts: 'attemptBoth' });
      if (result && result.data) {
        return parseUpiPayload(result.data);
      }
    }

    return null;
  } catch (err) {
    console.error('Error scanning QR from buffer:', err.message);
    return null;
  }
}

/**
 * Parse verified receiver parameters from UPI URI string
 */
function parseUpiPayload(rawString) {
  if (!rawString || typeof rawString !== 'string') return null;

  try {
    // Expected format: upi://pay?pa=...&pn=...
    const url = new URL(rawString.trim());
    const pa = url.searchParams.get('pa') || '';
    const pn = url.searchParams.get('pn') || '';
    const mc = url.searchParams.get('mc') || '';
    const aid = url.searchParams.get('aid') || '';

    return {
      success: true,
      rawPayload: rawString.trim(),
      upiId: pa.trim(),
      payeeName: pn.trim(),
      merchantCode: mc.trim(),
      appId: aid.trim()
    };
  } catch {
    // If not standard URL format, parse via regex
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

/**
 * Get verified receiver details directly from the uploaded original QR image file
 */
export function getVerifiedReceiverFromImage(imagePath = null) {
  if (cachedQrData) return cachedQrData;

  const targetPath = imagePath || path.resolve(process.cwd(), 'public/nirjari-gpay-qr.jpg');

  if (!fs.existsSync(targetPath)) {
    console.warn('QR image file does not exist at:', targetPath);
    return null;
  }

  try {
    const buf = fs.readFileSync(targetPath);
    const result = scanQrCodeFromBuffer(buf);
    if (result && result.success) {
      cachedQrData = {
        ...result,
        imagePath: '/nirjari-gpay-qr.jpg',
        verifiedAt: new Date().toISOString()
      };
      console.log('✅ [QR Scanner] Decoded receiver details from original screenshot:');
      console.log(`   Payee Name: "${cachedQrData.payeeName}"`);
      console.log(`   UPI ID: "${cachedQrData.upiId}"`);
      return cachedQrData;
    }
  } catch (err) {
    console.error('Failed to scan uploaded QR image:', err.message);
  }

  return null;
}

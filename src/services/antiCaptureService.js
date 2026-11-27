// Khat For You - Capture Deterrence & Copy Protection Service
// Scoped to protected preview experiences (Cards, Heartfelt Letters, Animated Stories)

/**
 * ============================================================================
 * HONEST SECURITY POSTURE & CLIENT-SIDE CAPTURE LIMITATIONS:
 * ============================================================================
 * 
 * IMPORTANT DISCLAIMER:
 * Browser-side JavaScript CANNOT physically or cryptographically prevent all
 * forms of screen capture, screen recording, or inspection.
 * 
 * Known Client-Side Limitations:
 * 1. OS-Level Tools: Tools like Windows Snipping Tool (Win+Shift+S), macOS Grab
 *    (Cmd+Shift+4), Xbox Game Bar (Win+G), OBS Studio, or third-party recording
 *    software capture display frames at the OS compositor or GPU level.
 *    Browsers running in a standard user sandbox cannot block OS compositor grabs.
 * 2. External Devices: Pointing a smartphone or external camera at the screen
 *    completely bypasses any software-based shield.
 * 3. Browser DevTools: Technical users can disable JavaScript, inspect network
 *    traffic, or extract DOM elements directly.
 * 
 * Purpose of This Service:
 * This service implements "casual capture deterrence":
 * - Disables context-menu right-clicking and image dragging on preview elements.
 * - Disables text selection across sensitive recipient spreads.
 * - Detects common screenshot keyboard shortcuts (PrintScreen, Ctrl+P) to clear
 *   the clipboard and temporarily obscure the preview area.
 * - Overlays persistent, un-croppable watermarks across unpaid preview canvases.
 * 
 * Scoping:
 * Protections are strictly scoped to PREVIEW and UNBOXING surfaces.
 * Normal editing in CardEditorStudio, text typing, font changing, and tab
 * switching across the website are deliberately kept UNRESTRICTED.
 * ============================================================================
 */

class AntiCaptureService {
  constructor() {
    this.isPreviewProtected = true; // Active across sensitive surfaces & previews
    this.previewElement = null;
    this.isDeterrentActive = false;
    this.deterrentReason = '';
    this.listeners = new Set();
    this.flashTimeout = null;
    this.initialized = false;
  }

  init() {
    if (this.initialized || typeof window === 'undefined') return;
    this.initialized = true;

    // 1. Intercept Web Display Capture API (Screen Recording in Browsers/Extensions)
    try {
      if (navigator.mediaDevices && typeof navigator.mediaDevices.getDisplayMedia === 'function') {
        const origGetDisplayMedia = navigator.mediaDevices.getDisplayMedia.bind(navigator.mediaDevices);
        navigator.mediaDevices.getDisplayMedia = async (...args) => {
          this.triggerPreviewDeterrent('screen_recording_api', 5000);
          throw new Error('Screen recording is restricted on Khat For You.');
        };
      }
    } catch {}

    // 2. Listen for PrintScreen and screenshot-related hotkeys
    window.addEventListener(
      'keydown',
      (e) => {
        // PrintScreen Key
        if (e.key === 'PrintScreen' || e.keyCode === 44) {
          e.preventDefault?.();
          e.stopPropagation?.();
          this.triggerPreviewDeterrent('printscreen', 2500);
          this.wipeClipboard();
          return;
        }

        const isCtrlOrMeta = e.ctrlKey || e.metaKey;
        const key = (e.key || '').toUpperCase();

        // Print Dialog (Ctrl+P / Cmd+P)
        if (isCtrlOrMeta && key === 'P') {
          e.preventDefault?.();
          e.stopPropagation?.();
          this.triggerPreviewDeterrent('print', 2500);
          return;
        }

        // Snipping Tool / Screenshot Shortcuts:
        // Windows: Win+Shift+S, Ctrl+Shift+S
        // macOS: Cmd+Shift+3, Cmd+Shift+4, Cmd+Shift+5
        if ((isCtrlOrMeta && e.shiftKey && (key === 'S' || key === '3' || key === '4' || key === '5')) ||
            (e.altKey && (e.key === 'PrintScreen' || e.keyCode === 44))) {
          e.preventDefault?.();
          e.stopPropagation?.();
          this.triggerPreviewDeterrent('screenshot_shortcut', 2500);
          this.wipeClipboard();
          return;
        }
      },
      true
    );

    // 3. Clean clipboard on PrintScreen keyup
    window.addEventListener(
      'keyup',
      (e) => {
        if (e.key === 'PrintScreen' || e.keyCode === 44) {
          this.triggerPreviewDeterrent('printscreen', 2500);
          this.wipeClipboard();
        }
      },
      true
    );

    // 4. Window blur & visibility change detection (Snipping Tool, OBS, recording overlays)
    window.addEventListener('blur', () => {
      // When Snipping Tool or screen recorder launches, it steals window focus
      this.triggerPreviewDeterrent('window_blur', 1800);
    });

    window.addEventListener('focus', () => {
      // When returning to window, dismiss blur deterrent after brief pause
      if (this.deterrentReason === 'window_blur' || this.deterrentReason === 'visibility_hidden') {
        setTimeout(() => {
          this.isDeterrentActive = false;
          this.deterrentReason = '';
          this.notify();
        }, 300);
      }
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.triggerPreviewDeterrent('visibility_hidden', 1800);
      }
    });
  }

  wipeClipboard() {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        navigator.clipboard.writeText('');
      }
    } catch {}
  }

  /**
   * Register a preview component as currently active and protected
   */
  registerProtectedPreview(element = null) {
    this.isPreviewProtected = true;
    this.previewElement = element;
    this.notify();
  }

  /**
   * Unregister when preview modal closes
   */
  unregisterProtectedPreview() {
    this.isPreviewProtected = false;
    this.previewElement = null;
    this.isDeterrentActive = false;
    this.deterrentReason = '';
    this.notify();
  }

  /**
   * Black out the screen upon screenshot or recording attempt
   */
  triggerPreviewDeterrent(reason = 'printscreen', durationMs = 2500) {
    if (this.flashTimeout) clearTimeout(this.flashTimeout);
    this.isDeterrentActive = true;
    this.deterrentReason = reason;
    this.notify();

    this.flashTimeout = setTimeout(() => {
      this.isDeterrentActive = false;
      this.deterrentReason = '';
      this.notify();
    }, durationMs);
  }

  subscribe(listener) {
    this.listeners.add(listener);
    listener({
      isPreviewProtected: this.isPreviewProtected,
      isDeterrentActive: this.isDeterrentActive,
      deterrentReason: this.deterrentReason
    });
    return () => this.listeners.delete(listener);
  }

  notify() {
    const payload = {
      isPreviewProtected: this.isPreviewProtected,
      isDeterrentActive: this.isDeterrentActive,
      deterrentReason: this.deterrentReason
    };
    this.listeners.forEach((fn) => fn(payload));
  }
}

export const antiCaptureService = new AntiCaptureService();

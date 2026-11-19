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
    this.isPreviewProtected = false;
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

    // Listen for PrintScreen and screenshot-related hotkeys
    window.addEventListener(
      'keydown',
      (e) => {
        // Only trigger deterrent behavior if a protected preview is currently active
        if (!this.isPreviewProtected) return;

        // PrintScreen Key
        if (e.key === 'PrintScreen' || e.keyCode === 44) {
          e.preventDefault?.();
          this.triggerPreviewDeterrent('printscreen', 1500);
          try {
            navigator.clipboard?.writeText?.('');
          } catch {}
          return;
        }

        const isCtrlOrMeta = e.ctrlKey || e.metaKey;
        const key = (e.key || '').toUpperCase();

        // Print Dialog (Ctrl+P / Cmd+P)
        if (isCtrlOrMeta && key === 'P') {
          e.preventDefault?.();
          e.stopPropagation?.();
          this.triggerPreviewDeterrent('print', 1500);
          return;
        }

        // Snipping Tool / Screenshot Shortcuts (Win+Shift+S / Ctrl+Shift+S / Cmd+Shift+4)
        if (isCtrlOrMeta && e.shiftKey && (key === 'S' || key === '4' || key === '3')) {
          e.preventDefault?.();
          this.triggerPreviewDeterrent('screenshot_shortcut', 1500);
          return;
        }
      },
      true
    );

    // Clean clipboard on PrintScreen keyup
    window.addEventListener(
      'keyup',
      (e) => {
        if (!this.isPreviewProtected) return;
        if (e.key === 'PrintScreen' || e.keyCode === 44) {
          this.triggerPreviewDeterrent('printscreen', 1500);
          try {
            navigator.clipboard?.writeText?.('');
          } catch {}
        }
      },
      true
    );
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
   * Briefly blur/obscure the protected preview upon screenshot attempt
   */
  triggerPreviewDeterrent(reason = 'printscreen', durationMs = 1500) {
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

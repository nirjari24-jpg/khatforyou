import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Film,
  Download,
  Check,
  Sparkles,
  Share2,
  Play,
  RotateCcw,
  Layers,
  Clock,
  AlertCircle
} from 'lucide-react';
import { SceneVisualLayer } from '../scenes/SceneVisualLayer';
import { resolveFontFamily } from '../../data/templates';
import {
  captureElementFrame,
  encodeCanvasesToGIF,
  encodeCanvasesToVideo,
  downloadBlob,
  getSupportedVideoMimeType
} from '../../services/videoExportService';
import { triggerFX } from '../../services/fxEngine';
import { soundEngine } from '../../services/audioSynth';
import { getItemPaymentStatus, PAYMENT_STATUS, PAYMENT_CONFIG } from '../../services/paymentService';
import { KhatPaymentModal } from '../KhatPaymentModal';

export const AnimatedExportVideoModal = ({
  letter,
  activeSceneIndex = 0,
  isOpen = false,
  onClose = () => {}
}) => {
  const [format, setFormat] = useState('video'); // 'video' | 'gif'
  const [scope, setScope] = useState('current'); // 'current' | 'all'
  const [fps, setFps] = useState(24);
  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState({ phase: '', current: 0, total: 0, percentage: 0 });
  const [exportedResult, setExportedResult] = useState(null); // { url, blob, filename, type }
  const [errorMsg, setErrorMsg] = useState(null);
  const [isPaid, setIsPaid] = useState(() => {
    return letter?.isApproved || getItemPaymentStatus(letter?.id) === PAYMENT_STATUS.APPROVED;
  });
  const [showPaymentModal, setShowPaymentModal] = useState(false);

  useEffect(() => {
    const handlePaymentUpdate = () => {
      const approved = letter?.isApproved || getItemPaymentStatus(letter?.id) === PAYMENT_STATUS.APPROVED;
      setIsPaid(approved);
    };
    window.addEventListener('khat:payment_updated', handlePaymentUpdate);
    return () => window.removeEventListener('khat:payment_updated', handlePaymentUpdate);
  }, [letter]);

  // Dedicated offscreen render stage time state for stepped deterministic rendering
  const [renderSceneIdx, setRenderSceneIdx] = useState(activeSceneIndex);
  const [renderLocalTime, setRenderLocalTime] = useState(0);

  const scenes = letter?.scenes || [];
  const currentScene = scenes[renderSceneIdx] || scenes[0];

  const abortRef = useRef(false);

  useEffect(() => {
    return () => {
      // Cleanup object URL on unmount
      if (exportedResult?.url) {
        URL.revokeObjectURL(exportedResult.url);
      }
    };
  }, [exportedResult]);

  if (!isOpen) return null;

  const handleStartExport = async () => {
    soundEngine.playPop();
    setIsExporting(true);
    setErrorMsg(null);
    setExportedResult(null);
    abortRef.current = false;

    try {
      const stageEl = document.getElementById('export-card-stage');
      if (!stageEl) {
        throw new Error('Export staging stage not mounted in DOM');
      }

      // Calculate total duration and scene sequence
      const scenesToExport = scope === 'all'
        ? scenes
        : [scenes[activeSceneIndex] || scenes[0]];

      const frameRate = format === 'gif' ? Math.min(16, fps) : fps;
      const capturedCanvases = [];

      // Render each scene frame by frame
      for (let sIdx = 0; sIdx < scenesToExport.length; sIdx++) {
        if (abortRef.current) break;

        const sc = scenesToExport[sIdx];
        const scDuration = sc.duration || 4.5;
        const totalSceneFrames = Math.ceil(scDuration * frameRate);

        setRenderSceneIdx(scope === 'all' ? sIdx : activeSceneIndex);

        for (let f = 0; f < totalSceneFrames; f++) {
          if (abortRef.current) break;

          const t = f / frameRate;
          setRenderLocalTime(t);

          // Allow React and DOM a tick to update visual transforms and typewriter text
          await new Promise((r) => requestAnimationFrame(r));
          await new Promise((r) => setTimeout(r, 12));

          const canvas = await captureElementFrame(stageEl, {
            pixelRatio: format === 'gif' ? 1.0 : 1.5
          });
          capturedCanvases.push(canvas);

          const overallCurrent = capturedCanvases.length;
          const overallTotal = scenesToExport.reduce((acc, s) => acc + Math.ceil((s.duration || 4.5) * frameRate), 0);

          setProgress({
            phase: 'capturing',
            current: overallCurrent,
            total: overallTotal,
            percentage: Math.min(99, Math.round((overallCurrent / overallTotal) * 100))
          });
        }
      }

      if (abortRef.current || capturedCanvases.length === 0) {
        setIsExporting(false);
        return;
      }

      // Encode into selected format
      let finalBlob = null;
      let filename = '';
      const safeTitle = (letter?.title || 'Aura_Story').replace(/[^a-zA-Z0-9_-]/g, '_');

      if (format === 'gif') {
        setProgress({ phase: 'encoding_gif', current: 0, total: capturedCanvases.length, percentage: 80 });
        finalBlob = await encodeCanvasesToGIF(capturedCanvases, {
          fps: frameRate,
          onProgress: setProgress
        });
        filename = `${safeTitle}.gif`;
      } else {
        setProgress({ phase: 'encoding_video', current: 0, total: capturedCanvases.length, percentage: 85 });
        const result = await encodeCanvasesToVideo(capturedCanvases, {
          fps: frameRate,
          onProgress: setProgress
        });
        finalBlob = result.blob;
        filename = `${safeTitle}.${result.ext}`;
      }

      const resultUrl = URL.createObjectURL(finalBlob);
      setExportedResult({
        url: resultUrl,
        blob: finalBlob,
        filename,
        type: format
      });

      triggerFX('hearts');
      soundEngine.playChime();
    } catch (err) {
      console.error('Export error:', err);
      setErrorMsg(err.message || 'Failed to export scene. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownload = () => {
    if (!isPaid) {
      setShowPaymentModal(true);
      return;
    }
    if (!exportedResult?.blob) return;
    soundEngine.playPop();
    downloadBlob(exportedResult.blob, exportedResult.filename);
  };

  const handleCancel = () => {
    abortRef.current = true;
    setIsExporting(false);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#3b0914]/80 backdrop-blur-md flex items-center justify-center p-4">
      {/* Offscreen Staging Container: Dedicated clean render card for pixel-perfect frame capture */}
      <div
        style={{
          position: 'fixed',
          left: '-9999px',
          top: 0,
          width: '420px',
          height: '580px',
          pointerEvents: 'none',
          zIndex: -10,
          opacity: 0.99
        }}
      >
        <div
          id="export-card-stage"
          className="relative w-[420px] h-[580px] rounded-3xl overflow-hidden bg-[#fffdf9] select-none"
          style={{
            aspectRatio: '420 / 580',
            background: currentScene?.background?.gradient || 'linear-gradient(135deg, #fffdf9 0%, #fdeaea 100%)'
          }}
        >
          {/* Background Gingham */}
          <div
            className={`absolute inset-0 pointer-events-none opacity-25 z-0 ${
              currentScene?.background?.pattern === 'gingham-red'
                ? 'bg-gingham-red'
                : currentScene?.background?.pattern === 'gingham-vanilla'
                ? 'bg-gingham-vanilla'
                : 'bg-gingham-pink'
            }`}
          />

          {/* Visual Layer */}
          <SceneVisualLayer
            visual={currentScene?.visual}
            isPlaying={true}
            sceneLocalTime={renderLocalTime}
            reducedMotion={false}
          />

          {/* Decorative Vintage Scallop Edge */}
          <div className="absolute inset-3 rounded-2xl border-2 border-dashed border-[#f8c8ce]/70 pointer-events-none z-10" />

          {/* Scene Elements */}
          {(currentScene?.elements || []).map((el) => {
            const anim = el.animation || { delay: 0.2 };
            const isVisible = renderLocalTime >= (anim.delay || 0);
            return (
              <div
                key={el.id}
                className="absolute transition-opacity duration-150"
                style={{
                  left: `${el.x}%`,
                  top: `${el.y}%`,
                  maxWidth: '360px',
                  width: el.width ? `${el.width}px` : 'fit-content',
                  transform: `translate(-50%, -50%) rotate(${el.rotation || 0}deg)`,
                  opacity: isVisible ? (el.opacity ?? 1) : 0,
                  zIndex: 22
                }}
              >
                {el.type === 'text' && (
                  <div
                    style={{
                      fontFamily: resolveFontFamily(el.fontFamily),
                      fontSize: `${el.fontSize || 18}px`,
                      color: el.color || '#4a0717',
                      textAlign: el.textAlign || 'center',
                      fontWeight: el.fontWeight || (el.bold ? 'bold' : 'normal'),
                      fontStyle: el.fontStyle || (el.italic ? 'italic' : 'normal'),
                      lineHeight: 1.35
                    }}
                    className={`relative px-2 py-1 break-words transition-all ${
                      el.bubbleStyle === 'speech'
                        ? 'bg-[#fffdf9] border-2 border-[#6e0d25] rounded-2xl shadow-md p-2.5 backdrop-blur-xs'
                        : el.bubbleStyle === 'heart'
                        ? 'bg-[#fdeaea] border-2 border-[#e11d48] text-[#9a0002] rounded-2xl shadow-md p-2.5'
                        : el.bubbleStyle === 'thought'
                        ? 'bg-[#fffdf9] border-2 border-[#6e0d25] rounded-3xl shadow-md p-2.5'
                        : 'bg-transparent border-0 shadow-none'
                    }`}
                  >
                    {/* Optional Pointer Tail if styled as speech/dialogue bubble */}
                    {el.bubbleStyle === 'speech' && (
                      <div className="absolute left-1/2 -bottom-2 -translate-x-1/2 w-3.5 h-3.5 rotate-45 border-r-2 border-b-2 bg-[#fffdf9] border-[#6e0d25]" />
                    )}
                    {el.bubbleStyle === 'heart' && (
                      <>
                        <span className="absolute -top-2.5 -right-2 text-xs select-none">💖</span>
                        <div className="absolute left-1/2 -bottom-2 -translate-x-1/2 w-3.5 h-3.5 rotate-45 border-r-2 border-b-2 bg-[#fdeaea] border-[#e11d48]" />
                      </>
                    )}
                    {el.bubbleStyle === 'thought' && (
                      <div className="absolute left-1/2 -bottom-3 -translate-x-1/2 flex flex-col items-center space-y-0.5">
                        <div className="w-2 h-2 rounded-full bg-[#fffdf9] border-2 border-[#6e0d25]" />
                        <div className="w-1.5 h-1.5 rounded-full bg-[#fffdf9] border-2 border-[#6e0d25]" />
                      </div>
                    )}
                    <p
                      className="whitespace-pre-wrap break-words min-w-[40px] max-w-[340px]"
                      style={{
                        textAlign: el.textAlign || 'center',
                        fontWeight: el.fontWeight || (el.bold ? 'bold' : 'normal'),
                        fontStyle: el.fontStyle || (el.italic ? 'italic' : 'normal')
                      }}
                    >
                      {el.content}
                    </p>
                  </div>
                )}
                {el.type === 'image' && el.content && (
                  <div className="p-2 rounded-2xl bg-[#fffdf9] border-2 border-[#f8c8ce] shadow-md flex flex-col items-center w-full h-full">
                    <img
                      src={el.content}
                      alt={el.caption || 'Memory'}
                      className="w-full h-full rounded-xl object-cover"
                    />
                    {el.caption && (
                      <p className="font-handwritten text-xs text-[#9a0002] font-bold mt-1 text-center truncate w-full">
                        {el.caption}
                      </p>
                    )}
                  </div>
                )}
                {el.type === 'sticker' && (
                  <div style={{ fontSize: `${el.fontSize || 48}px` }} className="select-none">
                    {el.content}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Visible Modal Dialog */}
      <div className="w-full max-w-lg cream-card p-6 sm:p-7 border-2 border-[#f8c8ce] shadow-2xl relative animate-scaleUp">
        {/* Close Button */}
        <button
          onClick={onClose}
          disabled={isExporting}
          className="absolute top-5 right-5 p-1.5 rounded-full bg-[#faf4ec] hover:bg-[#f5ebe1] text-[#6e0d25] transition-all disabled:opacity-40"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="flex items-center space-x-3 mb-6">
          <div className="w-11 h-11 rounded-2xl bg-[#fdeaea] border border-[#f8c8ce] text-[#9a0002] flex items-center justify-center shadow-xs">
            <Film className="w-6 h-6 text-[#9a0002]" />
          </div>
          <div>
            <h3 className="text-lg sm:text-xl font-bold font-display text-[#4a0717]">
              Export Video & GIF 🎬
            </h3>
            <p className="text-xs text-[#883144]">
              Download high-quality looping animation for Instagram Stories, TikTok & WhatsApp
            </p>
          </div>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* If Export Completed: Show Preview & Download */}
        {exportedResult ? (
          <div className="space-y-4 animate-fadeIn">
            <div className="bg-[#faf4ec] p-3 rounded-2xl border border-[#ebdcd0] flex flex-col items-center">
              <span className="text-xs font-bold text-[#6e0d25] mb-2 flex items-center space-x-1">
                <Sparkles className="w-3.5 h-3.5 text-[#9a0002]" />
                <span>Ready to Share!</span>
              </span>

              {exportedResult.type === 'gif' ? (
                <img
                  src={exportedResult.url}
                  alt="Exported GIF"
                  className="w-48 h-auto rounded-xl shadow-md border-2 border-[#fffdf9]"
                />
              ) : (
                <video
                  src={exportedResult.url}
                  controls
                  autoPlay
                  loop
                  playsInline
                  className="w-48 h-auto rounded-xl shadow-md border-2 border-[#fffdf9]"
                />
              )}
            </div>

            {/* Download / Unlock Button */}
            <div className="space-y-2">
              {!isPaid && (
                <div className="p-2.5 rounded-xl bg-gradient-to-r from-[#fff5f6] to-[#faf4ec] border border-[#f8c8ce] flex items-center justify-between text-xs">
                  <div className="flex items-center space-x-1.5 text-[#9a0002] font-bold">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>₹{PAYMENT_CONFIG.pricing.animated} One-Time Unlock (Direct UPI)</span>
                  </div>
                  <span className="text-[10px] bg-[#9a0002] text-white px-2 py-0.5 rounded-full font-bold">
                    0% Gateway Fee
                  </span>
                </div>
              )}

              <button
                onClick={handleDownload}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#9a0002] to-[#b30d1a] hover:from-[#b30d1a] text-white font-bold text-sm shadow-md shadow-[#9a0002]/20 flex items-center justify-center space-x-2 transition-all active:scale-98 cursor-pointer"
              >
                {isPaid ? (
                  <>
                    <Download className="w-4 h-4" />
                    <span>Download {exportedResult.type.toUpperCase()} ({exportedResult.filename})</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-pink-200" />
                    <span>Unlock & Download {exportedResult.type.toUpperCase()} (₹{PAYMENT_CONFIG.pricing.animated} UPI) ✨</span>
                  </>
                )}
              </button>
            </div>

            {/* Instagram / TikTok Quick Hint */}
            <div className="p-3 rounded-xl bg-[#fffdf9] border border-[#ebdcd0] text-xs text-[#6e0d25] flex items-start space-x-2.5">
              <Share2 className="w-4 h-4 text-[#9a0002] shrink-0 mt-0.5" />
              <div>
                <span className="font-bold block text-[#4a0717]">Direct Sharing Tip:</span>
                <span className="text-[11px] text-[#883144]">
                  Upload directly as an Instagram Story or TikTok Reel. The 9:16 vertical format and smooth entrance animations fit mobile screens naturally!
                </span>
              </div>
            </div>

            <div className="flex items-center space-x-2 pt-1">
              <button
                onClick={() => setExportedResult(null)}
                className="flex-1 py-2 rounded-xl bg-[#faf4ec] hover:bg-[#fdeaea] text-[#6e0d25] font-semibold text-xs border border-[#ebdcd0] transition-colors"
              >
                Change Settings & Re-Export
              </button>
              <button
                onClick={onClose}
                className="py-2 px-4 rounded-xl bg-[#6e0d25] hover:bg-[#881030] text-white font-bold text-xs transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          /* Export Configuration & Progress Options */
          <div className="space-y-4">
            {/* Format Selection */}
            <div>
              <label className="text-xs font-bold text-[#4a0717] block mb-2">Export Format</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={isExporting}
                  onClick={() => setFormat('video')}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    format === 'video'
                      ? 'bg-[#9a0002] text-white border-[#9a0002] shadow-sm'
                      : 'bg-[#faf4ec] text-[#6e0d25] border-[#ebdcd0] hover:bg-[#fffdf9]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold">🎬 MP4 / WebM Video</span>
                    {format === 'video' && <Check className="w-3.5 h-3.5" />}
                  </div>
                  <span className={`text-[10px] block ${format === 'video' ? 'text-white/80' : 'text-[#883144]'}`}>
                    Best for Instagram Stories, TikTok & Reels (Fluid 24-30fps)
                  </span>
                </button>

                <button
                  type="button"
                  disabled={isExporting}
                  onClick={() => setFormat('gif')}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    format === 'gif'
                      ? 'bg-[#9a0002] text-white border-[#9a0002] shadow-sm'
                      : 'bg-[#faf4ec] text-[#6e0d25] border-[#ebdcd0] hover:bg-[#fffdf9]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold">✨ Looping GIF</span>
                    {format === 'gif' && <Check className="w-3.5 h-3.5" />}
                  </div>
                  <span className={`text-[10px] block ${format === 'gif' ? 'text-white/80' : 'text-[#883144]'}`}>
                    Compact animated GIF loop for messaging, Discord & email
                  </span>
                </button>
              </div>
            </div>

            {/* Scope Selection: Current Scene vs Full Letter */}
            <div>
              <label className="text-xs font-bold text-[#4a0717] block mb-2">Scope</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={isExporting}
                  onClick={() => setScope('current')}
                  className={`p-2.5 rounded-xl border text-left transition-all ${
                    scope === 'current'
                      ? 'bg-[#fdeaea] border-[#f8c8ce] text-[#9a0002] font-bold shadow-xs'
                      : 'bg-[#faf4ec] border-[#ebdcd0] text-[#6e0d25] hover:bg-[#fffdf9]'
                  }`}
                >
                  <div className="text-xs font-bold flex items-center justify-between">
                    <span>Current Scene</span>
                    <span className="text-[10px] font-mono opacity-80">
                      {scenes[activeSceneIndex]?.duration || 4.5}s
                    </span>
                  </div>
                  <span className="text-[10px] text-[#883144] block mt-0.5">
                    Scene {activeSceneIndex + 1}: {scenes[activeSceneIndex]?.title || 'Story Scene'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={isExporting}
                  onClick={() => setScope('all')}
                  className={`p-2.5 rounded-xl border text-left transition-all ${
                    scope === 'all'
                      ? 'bg-[#fdeaea] border-[#f8c8ce] text-[#9a0002] font-bold shadow-xs'
                      : 'bg-[#faf4ec] border-[#ebdcd0] text-[#6e0d25] hover:bg-[#fffdf9]'
                  }`}
                >
                  <div className="text-xs font-bold flex items-center justify-between">
                    <span>Full Story</span>
                    <span className="text-[10px] font-mono opacity-80">{scenes.length} Scenes</span>
                  </div>
                  <span className="text-[10px] text-[#883144] block mt-0.5">
                    All scenes rendered in sequence
                  </span>
                </button>
              </div>
            </div>

            {/* Frame Rate / Quality Pill */}
            <div className="flex items-center justify-between text-xs pt-1">
              <span className="font-semibold text-[#6e0d25]">Frame Rate:</span>
              <div className="flex items-center space-x-1.5">
                {[15, 24, 30].map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    disabled={isExporting}
                    onClick={() => setFps(rate)}
                    className={`px-2.5 py-0.5 rounded-lg text-xs font-mono font-bold transition-all ${
                      fps === rate
                        ? 'bg-[#9a0002] text-white'
                        : 'bg-[#faf4ec] text-[#6e0d25] border border-[#ebdcd0]'
                    }`}
                  >
                    {rate} FPS
                  </button>
                ))}
              </div>
            </div>

            {/* Live Progress Bar during rendering */}
            {isExporting ? (
              <div className="space-y-2 pt-2 animate-fadeIn">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#9a0002] flex items-center space-x-1">
                    <Sparkles className="w-3.5 h-3.5 animate-spin" />
                    <span>
                      {progress.phase === 'capturing'
                        ? `Capturing Frame ${progress.current} of ${progress.total}...`
                        : progress.phase === 'encoding_gif'
                        ? 'Assembling Animated GIF...'
                        : 'Encoding Video Stream...'}
                    </span>
                  </span>
                  <span className="font-mono font-bold text-[#6e0d25]">{progress.percentage}%</span>
                </div>

                <div className="w-full h-3 bg-[#ebdcd0] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#9a0002] to-[#c81e3b] transition-all duration-150 rounded-full"
                    style={{ width: `${progress.percentage}%` }}
                  />
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    onClick={handleCancel}
                    className="text-xs text-[#883144] hover:text-red-600 underline font-semibold"
                  >
                    Cancel Export
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleStartExport}
                className="w-full py-3 mt-2 rounded-xl bg-gradient-to-r from-[#9a0002] to-[#b30d1a] hover:from-[#b30d1a] text-white font-bold text-sm shadow-md shadow-[#9a0002]/20 flex items-center justify-center space-x-2 transition-all active:scale-98"
              >
                <Film className="w-4 h-4" />
                <span>
                  Start Export ({format === 'gif' ? 'GIF' : 'Video'})
                </span>
              </button>
            )}
          </div>
        )}
      </div>

      <KhatPaymentModal
        isOpen={showPaymentModal}
        onClose={() => setShowPaymentModal(false)}
        itemId={letter?.id}
        itemType="animated"
        title="Unlock Animated Storybook HD Export"
        onSuccess={() => {
          setIsPaid(true);
          if (exportedResult?.blob) {
            soundEngine.playPop();
            downloadBlob(exportedResult.blob, exportedResult.filename);
          }
        }}
      />
    </div>
  );
};

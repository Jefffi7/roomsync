import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Upload,
  ShieldCheck,
  ShieldAlert,
  ScanLine,
  ArrowRight,
  X,
  SwitchCamera,
  Sparkles,
  Award,
  Cpu,
} from 'lucide-react';
import { captureFrameFromSource, verifyTaskWithAI, calculatePerformanceReward } from '../utils/visionAnalyzer';
import { playShutter, playScanSweep } from '../utils/soundFx';

export function CameraInspectionModal({
  task,
  isTopPriority,
  streakMultiplier,
  roomProfile,
  onClose,
  onVerified,
  onRejected,
}) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const phoneAfterRef = useRef(null);
  const uploadAfterRef = useRef(null);

  const [facingMode, setFacingMode] = useState('environment');
  const [cameraStatus, setCameraStatus] = useState('initializing');
  const [afterFrame, setAfterFrame] = useState(null);
  const [isScanning, setIsScanning] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!task) return undefined;
    setAfterFrame(null);
    setResult(null);

    let cancelled = false;
    async function initCam() {
      setCameraStatus('initializing');
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        if (!cancelled) setCameraStatus('unavailable');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: facingMode }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
        if (cancelled) { stream.getTracks().forEach((t) => t.stop()); return; }
        streamRef.current = stream;
        if (videoRef.current) videoRef.current.srcObject = stream;
        setCameraStatus('active');
      } catch {
        if (!cancelled) setCameraStatus('unavailable');
      }
    }
    initCam();
    return () => {
      cancelled = true;
      if (streamRef.current) { streamRef.current.getTracks().forEach((t) => t.stop()); streamRef.current = null; }
    };
  }, [task, facingMode]);

  if (!task) return null;

  const runAICheck = (frame) => {
    setIsScanning(true);
    setResult(null);
    playScanSweep();
    setTimeout(() => {
      const inspection = verifyTaskWithAI(task, frame, roomProfile);
      setIsScanning(false);
      if (inspection.passed) {
        const rewardPreview = calculatePerformanceReward(task, inspection, streakMultiplier, isTopPriority);
        setResult({ ...inspection, rewardPreview });
      } else {
        setResult(inspection);
        onRejected(inspection.rejectionReason || 'AI could not confirm this task yet.');
      }
    }, 700);
  };

  const handleCaptureLive = () => {
    if (!videoRef.current || cameraStatus !== 'active') return;
    playShutter();
    const frame = captureFrameFromSource(videoRef.current);
    if (!frame) return;
    setAfterFrame(frame);
    runAICheck(frame);
  };

  const handleUploadImage = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        playShutter();
        const frame = captureFrameFromSource(img);
        if (!frame) return;
        setAfterFrame(frame);
        runAICheck(frame);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleConfirmSync = () => {
    if (!result || !result.passed) return;
    onVerified(task.id, { ...result, afterThumb: afterFrame?.thumbnailUrl, verifiedBy: 'ai-single-image' });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-5 bg-[#060B14]/80 backdrop-blur-sm overflow-y-auto" role="dialog" aria-modal="true">
      <div className="w-full max-w-2xl max-h-[94dvh] flex flex-col rounded-[1.5rem] bg-[#121B2E] border border-[#26324A] shadow-2xl overflow-hidden text-[#EAF2FF] my-auto">
        <div className="bg-gradient-to-r from-[#0F2A2A] via-[#121B2E] to-[#1A2340] px-5 sm:px-6 py-3.5 border-b border-[#26324A] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#3DD6A3]/15 border border-[#3DD6A3]/40 text-[#3DD6A3] flex items-center justify-center shrink-0">
              <Cpu className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#3DD6A3] font-mono">AI Scan • Single Photo Check</p>
              <h2 className="font-display text-lg sm:text-xl font-bold truncate">Verify: {task.title}</h2>
            </div>
          </div>
          <button type="button" onClick={onClose} className="rounded-xl p-2 text-[#9FB0CC] hover:text-[#EAF2FF] hover:bg-white/5 cursor-pointer shrink-0" aria-label="Close">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-4 overflow-y-auto">
          <div className="rounded-2xl bg-[#0F1728] border border-[#26324A] px-4 py-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs sm:text-sm text-[#C9D7EE]">
              <span className="text-[#3DD6A3] font-semibold">After cleanup:</span> take 1 photo of the area. The AI will detect if this chore is done.
            </p>
            <div className="flex items-center gap-1.5">
              {isTopPriority && <span className="rounded-full bg-[#3DD6A3]/15 text-[#3DD6A3] border border-[#3DD6A3]/30 px-2.5 py-0.5 text-[10px] font-bold">+Priority Bonus</span>}
              <span className="rounded-full bg-[#F6C35C]/15 text-[#F6C35C] border border-[#F6C35C]/30 px-2.5 py-0.5 text-[10px] font-bold font-mono">x{streakMultiplier}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
            <div className="md:col-span-7 w-full min-w-0 relative aspect-[4/3] rounded-2xl overflow-hidden bg-[#060B14] border border-[#2A3A58] flex items-center justify-center">
              {cameraStatus === 'active' ? (
                <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
              ) : afterFrame ? (
                <img src={afterFrame.thumbnailUrl} alt="Scanned area" className="w-full h-full object-cover" />
              ) : (
                <div className="text-center p-5 space-y-2 text-[#9FB0CC]">
                  <Camera className="w-10 h-10 mx-auto text-[#3DD6A3]" />
                  <p className="text-sm font-semibold text-[#EAF2FF]">Use your phone camera to scan the area</p>
                  <p className="text-[11px]">Point at the {task.objectName?.toLowerCase() || 'area'} after you've cleaned it. The AI will check the image.</p>
                </div>
              )}

              {/* scan overlay */}
              <div className="pointer-events-none absolute inset-0 border border-[#3DD6A3]/20 m-2 rounded-xl">
                <span className="absolute top-2 left-2 rounded-md bg-[#060B14]/80 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#3DD6A3] font-mono">
                  {cameraStatus === 'active' ? 'LIVE SCAN' : 'AI CHECK'}
                </span>
                <span className="absolute bottom-2 right-2 rounded-md bg-[#060B14]/80 px-2 py-0.5 text-[10px] font-semibold text-[#EAF2FF] font-mono">{task.shortLabel || task.objectName}</span>
              </div>

              {cameraStatus === 'active' && (
                <button type="button" onClick={() => setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))} className="absolute top-3 right-3 rounded-xl bg-[#060B14]/80 text-[#EAF2FF] p-2 hover:bg-[#121B2E] cursor-pointer border border-[#2A3A58]" aria-label="Flip camera">
                  <SwitchCamera className="w-4 h-4" />
                </button>
              )}

              {isScanning && (
                <div className="absolute inset-0 bg-[#0B1220]/50 flex flex-col items-center justify-center gap-2">
                  <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-[#3DD6A3]/20 to-transparent animate-scanline" />
                  <ScanLine className="w-9 h-9 text-[#3DD6A3] animate-pulse" />
                  <span className="rounded-full bg-[#060B14]/90 px-3.5 py-1.5 text-xs font-bold text-[#3DD6A3] font-mono">AI analyzing image...</span>
                </div>
              )}
            </div>

            <div className="md:col-span-5 min-w-0 flex flex-col gap-3">
              <div className="rounded-2xl border border-[#26324A] bg-[#0F1728] p-3 space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#9FB0CC]">Target</p>
                <p className="text-sm font-semibold text-[#EAF2FF]">{task.objectName}</p>
                <p className="text-xs text-[#9FB0CC] leading-relaxed">{task.realLifeHint}</p>
              </div>

              {afterFrame && (
                <div className="rounded-2xl border border-[#26324A] bg-[#0F1728] p-2.5 flex items-center gap-3">
                  <img src={afterFrame.thumbnailUrl} alt="Your scan" className="w-20 h-14 rounded-lg object-cover border border-[#2A3A58]" />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#EAF2FF]">Scanned image</p>
                    <p className="text-[11px] text-[#9FB0CC]">AI confidence check</p>
                  </div>
                </div>
              )}

              {result && (
                <div className={`rounded-2xl border p-3 text-xs space-y-1.5 ${result.passed ? 'bg-[#0F2A22] border-[#2E8B6E] text-[#BFF3DE]' : 'bg-[#2A1518] border-[#7A3038] text-[#FFD2D6]'}`}>
                  <div className="flex items-center justify-between font-bold">
                    <span className="inline-flex items-center gap-1.5">
                      {result.passed ? <ShieldCheck className="w-4 h-4 text-[#3DD6A3]" /> : <ShieldAlert className="w-4 h-4 text-[#FF7A7A]" />}
                      {result.passed ? 'AI Verified' : 'Not verified yet'}
                    </span>
                    <span className="font-mono">{result.confidence}%</span>
                  </div>
                  <p className="leading-snug">{result.passed ? result.feedback : result.rejectionReason}</p>
                  {result.passed && result.rewardPreview && (
                    <div className="pt-1.5 border-t border-[#2E8B6E]/50 flex items-center justify-between font-bold text-[11px]">
                      <span className="inline-flex items-center gap-1"><Award className="w-3.5 h-3.5 text-[#3DD6A3]" />Grade {result.rewardPreview.grade}</span>
                      <span className="text-[#3DD6A3] font-mono">+{result.rewardPreview.totalXp} XP</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {cameraStatus === 'active' && !result?.passed && (
              <button type="button" onClick={handleCaptureLive} disabled={isScanning} className="min-h-[48px] flex-1 sm:flex-none inline-flex items-center justify-center gap-2 rounded-xl bg-[#3DD6A3] hover:bg-[#2FC492] text-[#062016] px-5 py-3 text-sm font-bold shadow-lg shadow-[#3DD6A3]/10 cursor-pointer disabled:opacity-50">
                <Camera className="w-4 h-4" />
                {isScanning ? 'Analyzing...' : 'Scan with AI'}
              </button>
            )}

            <input ref={phoneAfterRef} type="file" accept="image/*" capture="environment" onChange={handleUploadImage} className="hidden" />
            <input ref={uploadAfterRef} type="file" accept="image/*" onChange={handleUploadImage} className="hidden" />

            {!result?.passed && (
              <>
                <button type="button" onClick={() => phoneAfterRef.current?.click()} disabled={isScanning} className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#18233A] hover:bg-[#1E2C47] border border-[#2A3A58] px-4 py-3 text-xs font-semibold text-[#EAF2FF] cursor-pointer">
                  <Camera className="w-4 h-4 text-[#3DD6A3]" />Phone Camera
                </button>
                <button type="button" onClick={() => uploadAfterRef.current?.click()} disabled={isScanning} className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#18233A] hover:bg-[#1E2C47] border border-[#2A3A58] px-4 py-3 text-xs font-semibold text-[#EAF2FF] cursor-pointer">
                  <Upload className="w-4 h-4 text-[#9FB0CC]" />Upload Photo
                </button>
              </>
            )}

            {result?.passed && (
              <button type="button" onClick={handleConfirmSync} className="w-full sm:w-auto sm:ml-auto min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#3DD6A3] hover:bg-[#2FC492] text-[#062016] px-6 py-3 text-sm font-bold shadow-lg cursor-pointer">
                <Sparkles className="w-4 h-4" />
                <span>Confirm & Sync to Virtual World</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>

          <p className="text-[11px] text-[#7F93B2] font-mono">No before/after needed — the AI checks this single photo for signs the task is done.</p>
        </div>
      </div>
    </div>
  );
}

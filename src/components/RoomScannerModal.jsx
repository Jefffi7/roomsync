import { useEffect, useRef, useState } from 'react';
import { Camera, Upload, ScanLine, RefreshCw, X, SwitchCamera, Plus, Check, ArrowRight } from 'lucide-react';
import { playScanSweep, playShutter } from '../lib/sound';

/** Grabs the current video frame as a JPEG blob at full camera resolution. */
function grabFrame(video) {
  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  canvas.getContext('2d').drawImage(video, 0, 0);
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9));
}

export function RoomScannerModal({ isOpen, onClose, canDismiss, focusChore, onScan, busy }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const phoneCameraInputRef = useRef(null);
  const fileInputRef = useRef(null);

  const [facingMode, setFacingMode] = useState('environment');
  const [cameraStatus, setCameraStatus] = useState('initializing');
  const [frozenUrl, setFrozenUrl] = useState(null);
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (isOpen) {
      setResult(null);
      setFrozenUrl(null);
    }
  }, [isOpen]);

  // Live camera (kept inside the page, so the browser never leaves the app)
  useEffect(() => {
    if (!isOpen) return undefined;
    let cancelled = false;
    async function startCamera() {
      setCameraStatus('initializing');
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraStatus('unavailable');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: facingMode }, width: { ideal: 1920 }, height: { ideal: 1080 } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) videoRef.current.srcObject = stream;
        setCameraStatus('active');
      } catch {
        if (!cancelled) setCameraStatus('unavailable');
      }
    }
    startCamera();
    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, [isOpen, facingMode]);

  useEffect(() => () => frozenUrl && URL.revokeObjectURL(frozenUrl), [frozenUrl]);

  if (!isOpen) return null;

  async function analyze(blob) {
    if (!blob) return;
    playShutter();
    playScanSweep();
    setResult(null);
    setFrozenUrl(URL.createObjectURL(blob));
    const res = await onScan(blob);
    if (res) setResult(res);
    else setFrozenUrl(null); // error is shown by the app; go back to the live view
  }

  async function handleCaptureLive() {
    const video = videoRef.current;
    if (!video || cameraStatus !== 'active' || !video.videoWidth) return;
    analyze(await grabFrame(video));
  }

  function handleImageFile(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) analyze(file);
  }

  const showVideo = cameraStatus === 'active' && !frozenUrl;
  const scan = result?.scan;
  const pending = result?.chores.filter((c) => c.status === 'pending') || [];

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md overflow-y-auto" role="dialog" aria-modal="true" aria-label={focusChore ? `Verify ${focusChore.title}` : 'Scan your room'}>
      <div className="relative w-full max-w-xl mx-auto min-h-full flex flex-col px-4 pb-6" style={{ paddingTop: 'max(1rem, env(safe-area-inset-top))' }}>
        <div className="glow-bg w-80 h-80 -top-20 -right-24 bg-[#8b7bff] !opacity-40" />

        {/* Header */}
        <div className="relative flex items-center justify-between gap-3 py-2">
          <div className="min-w-0">
            <h2 className="text-5xl truncate">{focusChore ? focusChore.title : 'Scan'}</h2>
            {focusChore && <p className="text-sm text-muted">Do it, then snap it.</p>}
          </div>
          {canDismiss && (
            <button type="button" onClick={onClose} className="btn bg-card w-11 h-11 shrink-0" aria-label="Close">
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Viewfinder */}
        <div className="relative mt-3 aspect-[3/4] sm:aspect-[4/3] w-full rounded-[32px] overflow-hidden bg-[#0c0c0e] viewfinder flex items-center justify-center">
          <video ref={videoRef} autoPlay playsInline muted className={`absolute inset-0 w-full h-full object-cover ${showVideo ? '' : 'hidden'}`} />
          {frozenUrl && <img src={frozenUrl} alt="Your photo" className="absolute inset-0 w-full h-full object-cover" />}
          {!showVideo && !frozenUrl && (
            <div className="text-center space-y-4">
              {cameraStatus === 'initializing' ? (
                <RefreshCw className="w-8 h-8 mx-auto animate-spin text-muted" />
              ) : (
                <>
                  <img src="/logo.png" alt="" className="w-24 h-24 mx-auto logo-glow opacity-80" />
                  <p className="text-sm text-muted">Camera off · use a photo</p>
                </>
              )}
            </div>
          )}

          {cameraStatus === 'active' && !frozenUrl && (
            <button
              type="button"
              onClick={() => setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))}
              className="btn glass !rounded-full absolute top-4 right-4 w-11 h-11"
              aria-label="Switch camera"
              title="Switch camera"
            >
              <SwitchCamera className="w-5 h-5" />
            </button>
          )}

          {busy && (
            <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
              <div className="scan-line" />
              <div className="relative glass !rounded-full px-5 py-2.5 text-sm flex items-center gap-2">
                <RefreshCw className="w-4 h-4 animate-spin" /> Reading your room…
              </div>
            </div>
          )}
        </div>

        {/* Camera controls */}
        <input ref={phoneCameraInputRef} type="file" accept="image/*" capture="environment" onChange={handleImageFile} className="hidden" />
        <input ref={fileInputRef} type="file" accept="image/*" onChange={handleImageFile} className="hidden" />
        {!result && (
          <div className="relative flex items-center justify-center gap-8 py-6">
            <button type="button" onClick={() => fileInputRef.current?.click()} disabled={busy} className="btn bg-card w-14 h-14" aria-label="Upload photo" title="Upload photo">
              <Upload className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={cameraStatus === 'active' ? handleCaptureLive : () => phoneCameraInputRef.current?.click()}
              disabled={busy}
              className="w-20 h-20 rounded-full border-4 border-white grid place-items-center cursor-pointer active:scale-95 transition-transform disabled:opacity-40"
              aria-label={cameraStatus === 'active' ? 'Take photo and scan' : 'Open phone camera'}
              title="Scan"
            >
              <span className="w-[62px] h-[62px] rounded-full bg-pop grid place-items-center">
                <ScanLine className="w-7 h-7" />
              </span>
            </button>
            <button type="button" onClick={() => phoneCameraInputRef.current?.click()} disabled={busy} className="btn bg-card w-14 h-14" aria-label="Phone camera app" title="Phone camera app">
              <Camera className="w-5 h-5" />
            </button>
          </div>
        )}

        {/* Results */}
        {result && scan && (
          <div className="relative space-y-6 pt-6">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-7xl text-lime font-mono leading-none">+{result.reward.points}</p>
                <p className="text-sm text-muted mt-2"><span className="capitalize">{scan.roomType}</span> · {scan.cleanliness}% clean</p>
              </div>
              <button type="button" onClick={() => { setFrozenUrl(null); setResult(null); }} className="btn bg-card px-4 py-2.5 text-sm">
                <RefreshCw className="w-4 h-4" /> Again
              </button>
            </div>

            {(result.reward.completed.length > 0 || pending.length > 0) && (
              <ul className="divide-y divide-line">
                {result.reward.completed.map((c) => (
                  <li key={c.id} className="flex items-center gap-3 py-3">
                    <span className="w-8 h-8 rounded-full bg-lime text-black grid place-items-center shrink-0"><Check className="w-4 h-4" strokeWidth={3} /></span>
                    <span className="flex-1 truncate">{c.title}</span>
                    <span className="font-mono text-lime">+{c.points}</span>
                  </li>
                ))}
                {pending.map((c) => (
                  <li key={c.id} className="flex items-center gap-3 py-3">
                    <span className={`w-8 h-8 rounded-full grid place-items-center shrink-0 ${result.newChores.some((n) => n.id === c.id) ? 'bg-pop' : 'bg-white/[0.07]'}`}>
                      <Plus className="w-4 h-4" />
                    </span>
                    <span className="flex-1 truncate">{c.title}</span>
                    <span className="font-mono text-muted">+{c.points}</span>
                  </li>
                ))}
              </ul>
            )}
            {pending.length === 0 && <p className="font-display text-4xl">Spotless <span className="text-lime">✦</span></p>}

            <button type="button" onClick={onClose} className="pill-cta w-full">
              <span>See my 3D room</span>
              <span className="arrow"><ArrowRight className="w-5 h-5" /></span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

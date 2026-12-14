import { useEffect, useRef, useState } from 'react';
import { Camera, Upload, Sparkles, ScanLine, CheckCircle2, RefreshCw, X, SwitchCamera, Cpu, User, Plus, Check } from 'lucide-react';
import { playScanSweep, playShutter } from '../lib/sound';

/** Grabs the current video frame as a JPEG blob at full camera resolution. */
function grabFrame(video) {
  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  canvas.getContext('2d').drawImage(video, 0, 0);
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9));
}

export function RoomScannerModal({ isOpen, onClose, canDismiss, focusChore, user, onSetUsername, onScan, busy }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const phoneCameraInputRef = useRef(null);
  const fileInputRef = useRef(null);

  const [facingMode, setFacingMode] = useState('environment');
  const [cameraStatus, setCameraStatus] = useState('initializing');
  const [frozenUrl, setFrozenUrl] = useState(null);
  const [result, setResult] = useState(null);
  const [nameDraft, setNameDraft] = useState(user?.name || '');
  const [nameMsg, setNameMsg] = useState(null);

  useEffect(() => {
    if (isOpen) {
      setResult(null);
      setFrozenUrl(null);
      setNameDraft(user?.name || '');
      setNameMsg(null);
    }
  }, [isOpen, user?.name]);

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

  async function saveName() {
    if (nameDraft.trim() === user?.name) return;
    try {
      await onSetUsername(nameDraft);
      setNameMsg({ ok: true, text: 'Username saved' });
    } catch (err) {
      setNameMsg({ ok: false, text: err.message });
    }
  }

  const showVideo = cameraStatus === 'active' && !frozenUrl;
  const scan = result?.scan;
  const pending = result?.chores.filter((c) => c.status === 'pending') || [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-5 bg-black/50 overflow-y-auto" role="dialog" aria-modal="true">
      <div className="w-full max-w-5xl max-h-[95dvh] flex flex-col card !rounded-xl !shadow-hard-lg overflow-hidden my-auto">
        <div className="bg-sun px-5 sm:px-6 py-3.5 border-b border-line flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-md border border-line bg-card flex items-center justify-center shrink-0">
              <Cpu className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider font-mono">AI scan · detect chores · build 3D world</p>
              <h2 className="text-lg sm:text-2xl font-extrabold leading-tight truncate">
                {focusChore ? `Verify: ${focusChore.title}` : 'Scan your space'}
              </h2>
            </div>
          </div>
          {canDismiss && (
            <button type="button" onClick={onClose} className="btn bg-card p-2 shrink-0" aria-label="Close">
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <div className="p-4 sm:p-6 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Camera column */}
          <div className="lg:col-span-6 space-y-3">
            {focusChore && (
              <p className="text-sm rounded-md border border-line bg-paper px-3 py-2">
                Do it for real: <strong>{focusChore.detail || focusChore.title}</strong> Then snap the area. The AI checks the new photo.
              </p>
            )}
            <div className="film-frame">
            <div className="relative aspect-[4/3] w-full rounded-sm overflow-hidden bg-black flex items-center justify-center">
              <video ref={videoRef} autoPlay playsInline muted className={`w-full h-full object-cover ${showVideo ? '' : 'hidden'}`} />
              {frozenUrl && <img src={frozenUrl} alt="Your photo" className="w-full h-full object-cover" />}
              {!showVideo && !frozenUrl && (
                <div className="text-center p-5 space-y-2 text-ink">
                  {cameraStatus === 'initializing' ? (
                    <RefreshCw className="w-9 h-9 mx-auto animate-spin" />
                  ) : (
                    <Camera className="w-10 h-10 mx-auto text-lime" />
                  )}
                  <p className="text-sm font-bold">{cameraStatus === 'initializing' ? 'Starting camera…' : 'Live camera not available'}</p>
                  {cameraStatus === 'unavailable' && (
                    <p className="text-[11px] max-w-xs mx-auto opacity-80">Allow camera access in your browser, or use Phone Camera / Upload Photo below.</p>
                  )}
                </div>
              )}

              <div className="pointer-events-none absolute inset-2.5 border border-lime/50 rounded-sm">
                <span className="absolute top-2 left-2 rounded-md bg-black/80 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-lime font-mono">
                  {busy ? 'AI READING…' : showVideo ? 'LIVE · AI READY' : 'SCAN FRAME'}
                </span>
              </div>

              {cameraStatus === 'active' && !frozenUrl && (
                <button
                  type="button"
                  onClick={() => setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))}
                  className="btn absolute top-3 right-3 bg-card p-2"
                  aria-label="Switch camera"
                  title="Switch camera"
                >
                  <SwitchCamera className="w-5 h-5" />
                </button>
              )}

              {busy && (
                <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                  <div className="scan-line" />
                  <div className="relative rounded-full border border-line bg-card px-4 py-2 text-xs font-extrabold flex items-center gap-2 font-mono">
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" /> AI detecting room & chores…
                  </div>
                </div>
              )}
            </div>
            </div>

            <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
              {cameraStatus === 'active' && !frozenUrl && (
                <button type="button" onClick={handleCaptureLive} disabled={busy} className="btn col-span-2 sm:flex-1 min-h-[52px] bg-lime px-4 text-base">
                  <ScanLine className="w-5 h-5" /> Scan with AI
                </button>
              )}
              {frozenUrl && !busy && (
                <button type="button" onClick={() => { setFrozenUrl(null); setResult(null); }} className="btn col-span-2 sm:flex-1 min-h-[52px] bg-card px-4">
                  <RefreshCw className="w-4 h-4" /> Scan again
                </button>
              )}
              <input ref={phoneCameraInputRef} type="file" accept="image/*" capture="environment" onChange={handleImageFile} className="hidden" />
              <button type="button" onClick={() => phoneCameraInputRef.current?.click()} disabled={busy} className="btn min-h-[48px] bg-card px-3.5 text-sm">
                <Camera className="w-4 h-4" /> Phone Camera
              </button>
              <input ref={fileInputRef} type="file" accept="image/*" onChange={handleImageFile} className="hidden" />
              <button type="button" onClick={() => fileInputRef.current?.click()} disabled={busy} className="btn min-h-[48px] bg-card px-3.5 text-sm">
                <Upload className="w-4 h-4" /> Upload Photo
              </button>
            </div>
            <p className="text-[11px] text-muted">Tip: stand in a corner and fit as much of the room as you can in one shot.</p>
          </div>

          {/* Results column */}
          <div className="lg:col-span-6 flex flex-col justify-between space-y-3.5">
            <div className="rounded-lg border border-line bg-paper p-3.5 space-y-3">
              <label className="block">
                <span className="text-[11px] font-extrabold uppercase tracking-wider inline-flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5" /> Your username (for your rank)
                </span>
                <div className="mt-1.5 flex gap-2">
                  <input
                    value={nameDraft}
                    onChange={(e) => { setNameDraft(e.target.value); setNameMsg(null); }}
                    maxLength={20}
                    className="flex-1 min-w-0 rounded-md border border-line bg-card px-3.5 py-2.5 text-sm font-bold outline-none focus:shadow-hard-sm"
                  />
                  {nameDraft.trim() !== user?.name && (
                    <button type="button" onClick={saveName} className="btn bg-ink text-paper px-3 text-sm">Save</button>
                  )}
                </div>
                {nameMsg && <span className={`text-xs font-bold ${nameMsg.ok ? 'text-cobalt' : 'text-pop'}`}>{nameMsg.text}</span>}
              </label>

              {scan ? (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold uppercase tracking-wider">AI detected</span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-extrabold font-mono capitalize">
                      <CheckCircle2 className="w-3.5 h-3.5 text-cobalt" /> {scan.roomType} · {scan.objects.length} objects
                    </span>
                  </div>
                  <p className="text-sm">{scan.summary}</p>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <p className="text-[11px] font-bold text-muted">Colours from your photo</p>
                      <div className="flex gap-1.5">
                        {[scan.palette.wall, scan.palette.floor, scan.palette.accent].map((c, i) => (
                          <span key={i} className="h-6 flex-1 rounded-lg border border-line" style={{ backgroundColor: c }} />
                        ))}
                      </div>
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] font-bold">
                        <span className="text-muted">Cleanliness</span>
                        <span className="font-mono">{scan.cleanliness}%</span>
                      </div>
                      <div className="h-3 rounded-full border border-line bg-card overflow-hidden mt-1.5">
                        <div className="h-full bg-lime" style={{ width: `${scan.cleanliness}%` }} />
                      </div>
                    </div>
                  </div>

                  <div className="rounded-md border border-line bg-card px-3 py-2 flex items-center justify-between">
                    <span className="text-sm font-extrabold">Points this scan</span>
                    <span className="font-mono text-xl font-extrabold text-pop">+{result.reward.points}</span>
                  </div>

                  {result.reward.completed.length > 0 && (
                    <div className="space-y-1">
                      <p className="text-[11px] font-extrabold uppercase tracking-wider">AI confirmed done</p>
                      {result.reward.completed.map((c) => (
                        <div key={c.id} className="flex items-center gap-2 text-sm">
                          <Check className="w-4 h-4 text-cobalt" strokeWidth={3} />
                          <span className="flex-1">{c.title}</span>
                          <span className="font-mono font-bold">+{c.points}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <p className="text-[11px] font-extrabold uppercase tracking-wider">Chores to do ({pending.length})</p>
                    <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                      {pending.length === 0 && <p className="text-sm">Nothing! The room looks spotless. 🎉</p>}
                      {pending.map((c) => (
                        <div key={c.id} className="rounded-md border border-line bg-card px-2.5 py-2 flex items-center justify-between gap-2 text-xs">
                          <div className="min-w-0">
                            <p className="font-extrabold truncate">
                              {result.newChores.some((n) => n.id === c.id) && <Plus className="inline w-3 h-3 text-pop mr-0.5" strokeWidth={3} />}
                              {c.title}
                            </p>
                            <p className="text-[11px] text-muted truncate">{c.detail}</p>
                          </div>
                          <span className="shrink-0 rounded-full border border-line bg-pop px-2 py-0.5 text-[10px] font-extrabold font-mono">+{c.points}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <div className="py-8 text-center space-y-1.5">
                  <p className="text-sm font-extrabold">{busy ? 'The AI is reading your photo…' : 'Snap a photo to let the AI analyze it'}</p>
                  <p className="text-[11px] text-muted">
                    It maps your furniture, spots chores, checks which ones you finished and rebuilds the 3D room.
                  </p>
                </div>
              )}
            </div>

            <button type="button" onClick={onClose} disabled={!result} className="btn w-full min-h-[52px] bg-pop px-5 text-base">
              <Sparkles className="w-5 h-5" />
              {result ? 'View my 3D world' : 'Scan a photo first'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

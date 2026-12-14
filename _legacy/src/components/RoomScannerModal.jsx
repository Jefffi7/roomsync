import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Upload,
  Sparkles,
  ScanLine,
  CheckCircle2,
  RefreshCw,
  X,
  SwitchCamera,
  Monitor,
  BedDouble,
  BookOpen,
  Coffee,
  ListOrdered,
  Cpu,
  User,
} from 'lucide-react';
import { ENVIRONMENT_LIST } from '../data/environments';
import { analyzeEnvironmentSurroundings, captureFrameFromSource, detectEnvironmentType } from '../utils/visionAnalyzer';
import { trainRoomAI } from '../utils/aiModel';
import { playScanSweep, playShutter } from '../utils/soundFx';

const ENV_ICONS = {
  'computer-lab': Monitor,
  'study-office': BookOpen,
  bedroom: BedDouble,
  breakroom: Coffee,
};

function drawSampleEnvironmentCanvas(envId = 'computer-lab') {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 240;
  const ctx = canvas.getContext('2d');
  if (envId === 'computer-lab') {
    ctx.fillStyle = '#DCE2E8'; ctx.fillRect(0, 0, 320, 145);
    ctx.fillStyle = '#AAB2BA'; ctx.fillRect(0, 145, 320, 95);
    ctx.fillStyle = '#6B727A'; ctx.fillRect(18, 108, 284, 38);
    [38, 128, 218].forEach((mx) => {
      ctx.fillStyle = '#25292E'; ctx.fillRect(mx, 56, 62, 42);
      ctx.fillStyle = '#BCE2FF'; ctx.fillRect(mx + 4, 60, 54, 34);
    });
    ctx.strokeStyle = '#2E3238'; ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(30 + i * 45, 148); ctx.bezierCurveTo(45 + i * 40, 185, 25 + i * 48, 215, 70 + i * 38, 200); ctx.stroke(); }
    return canvas;
  }
  if (envId === 'study-office') {
    ctx.fillStyle = '#EDE4D0'; ctx.fillRect(0, 0, 320, 145);
    ctx.fillStyle = '#C29A70'; ctx.fillRect(0, 145, 320, 95);
    ctx.fillStyle = '#9D7452'; ctx.fillRect(45, 102, 230, 44);
    ctx.fillStyle = '#2A2724'; ctx.fillRect(120, 62, 76, 44);
    ctx.fillStyle = '#E8F0F2'; ctx.fillRect(125, 67, 66, 34);
    for (let i = 0; i < 10; i++) { ctx.fillStyle = i % 2 === 0 ? '#FAF6EE' : '#D4A843'; ctx.fillRect(55 + i * 20, 108 + (i % 3) * 8, 14, 10); }
    return canvas;
  }
  ctx.fillStyle = '#E8DEC8'; ctx.fillRect(0, 0, 320, 145);
  ctx.fillStyle = '#B88F68'; ctx.fillRect(0, 145, 320, 95);
  ctx.fillStyle = '#F7E7A9'; ctx.fillRect(195, 22, 82, 70);
  ctx.fillStyle = '#7B746E'; ctx.fillRect(28, 108, 125, 58);
  for (let i = 0; i < 12; i++) { ctx.fillStyle = ['#C47464', '#6E859E', '#E3D2AE'][i % 3]; ctx.fillRect(45 + ((i * 37) % 230), 152 + ((i * 23) % 62), 18, 12); }
  return canvas;
}

export function RoomScannerModal({ isOpen, onClose, onConfirmRoom, canDismiss = false, defaultPlayerName = '' }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const phoneCameraInputRef = useRef(null);
  const fileInputRef = useRef(null);

  const [playerName, setPlayerName] = useState(defaultPlayerName || '');
  const [facingMode, setFacingMode] = useState('environment');
  const [cameraStatus, setCameraStatus] = useState('initializing');
  const [capturedFrames, setCapturedFrames] = useState([]);
  const [isScanning, setIsScanning] = useState(false);
  const [selectedEnvId, setSelectedEnvId] = useState(null);
  const [roomPreview, setRoomPreview] = useState(null);

  useEffect(() => { setPlayerName(defaultPlayerName || ''); }, [defaultPlayerName, isOpen]);
  useEffect(() => { trainRoomAI(); }, []);

  useEffect(() => {
    if (!isOpen) return undefined;
    let cancelled = false;
    async function startCamera() {
      setCameraStatus('initializing');
      if (streamRef.current) { streamRef.current.getTracks().forEach((t) => t.stop()); streamRef.current = null; }
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { if (!cancelled) setCameraStatus('unavailable'); return; }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: facingMode }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
        if (cancelled) { stream.getTracks().forEach((t) => t.stop()); return; }
        streamRef.current = stream;
        if (videoRef.current) videoRef.current.srcObject = stream;
        setCameraStatus('active');
      } catch { if (!cancelled) setCameraStatus('unavailable'); }
    }
    startCamera();
    return () => { cancelled = true; if (streamRef.current) { streamRef.current.getTracks().forEach((t) => t.stop()); streamRef.current = null; } };
  }, [isOpen, facingMode]);

  useEffect(() => {
    if (capturedFrames.length === 0) { setRoomPreview(null); return; }
    const profile = analyzeEnvironmentSurroundings(capturedFrames, {
      environmentId: selectedEnvId || undefined,
      layoutStyle: 'ai-generated',
      sourceMode: capturedFrames[0].sourceMode || 'camera',
    });
    setRoomPreview(profile);
  }, [capturedFrames, selectedEnvId]);

  if (!isOpen) return null;

  const processCapturedFrame = (frame) => {
    if (!frame) return;
    setIsScanning(true);
    playScanSweep();
    setTimeout(() => {
      setCapturedFrames((prev) => {
        const next = [...prev.slice(-2), frame];
        if (!selectedEnvId) {
          const detected = detectEnvironmentType(next);
          setSelectedEnvId(detected.environmentId);
        }
        return next;
      });
      setIsScanning(false);
    }, 450);
  };

  const handleCaptureLive = () => {
    if (!videoRef.current || cameraStatus !== 'active') return;
    playShutter();
    const frame = captureFrameFromSource(videoRef.current);
    if (frame) { frame.sourceMode = 'camera'; processCapturedFrame(frame); }
  };

  const handleImageFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        playShutter();
        const frame = captureFrameFromSource(img);
        if (frame) { frame.sourceMode = 'phone-upload'; processCapturedFrame(frame); }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSamplePreset = (envId) => {
    playShutter();
    const canvas = drawSampleEnvironmentCanvas(envId);
    const frame = captureFrameFromSource(canvas);
    if (frame) { frame.sourceMode = 'sample'; setSelectedEnvId(envId); setCapturedFrames([frame]); playScanSweep(); }
  };

  const canBuild = roomPreview && playerName.trim().length >= 2 && !isScanning;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-5 bg-[#060B14]/80 backdrop-blur-sm overflow-y-auto" role="dialog" aria-modal="true">
      <div className="w-full max-w-5xl max-h-[95dvh] flex flex-col rounded-[1.5rem] bg-[#121B2E] border border-[#26324A] shadow-2xl overflow-hidden text-[#EAF2FF] my-auto">
        <div className="bg-gradient-to-r from-[#0F2A2A] via-[#121B2E] to-[#1A2340] px-5 sm:px-6 py-3.5 border-b border-[#26324A] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#3DD6A3]/15 border border-[#3DD6A3]/40 text-[#3DD6A3] flex items-center justify-center shrink-0">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#3DD6A3] font-mono">AI Scan • Detect Chores • Generate 3D World</p>
              <h2 className="font-display text-lg sm:text-2xl font-bold leading-tight">Scan Your Space</h2>
            </div>
          </div>
          {canDismiss && (
            <button type="button" onClick={onClose} className="rounded-xl p-2 text-[#9FB0CC] hover:text-[#EAF2FF] hover:bg-white/5 cursor-pointer" aria-label="Close">
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <div className="p-4 sm:p-6 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 space-y-3">
            <div className="relative aspect-[4/3] w-full rounded-2xl overflow-hidden bg-[#060B14] border border-[#2A3A58] flex items-center justify-center">
              {cameraStatus === 'active' ? (
                <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
              ) : roomPreview ? (
                <img src={roomPreview.previewThumb} alt="Scanned environment" className="w-full h-full object-cover" />
              ) : (
                <div className="text-center p-5 space-y-2 text-[#9FB0CC]">
                  <Camera className="w-10 h-10 mx-auto text-[#3DD6A3]" />
                  <p className="text-sm font-semibold text-[#EAF2FF]">Point your phone at the space</p>
                  <p className="text-[11px] max-w-xs mx-auto">Scan a computer lab, study desk, bedroom, or lounge. The AI will detect the space and the chores to do.</p>
                </div>
              )}

              <div className="pointer-events-none absolute inset-2.5 border border-[#3DD6A3]/30 rounded-xl">
                <span className="absolute top-2 left-2 rounded-md bg-[#060B14]/80 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#3DD6A3] font-mono">{cameraStatus === 'active' ? 'LIVE • AI READY' : 'SCAN FRAME'}</span>
                <span className="absolute bottom-2 right-2 rounded-md bg-[#060B14]/80 px-2 py-0.5 text-[10px] font-semibold text-[#EAF2FF] font-mono">frames {capturedFrames.length}/3</span>
              </div>

              {cameraStatus === 'active' && (
                <button type="button" onClick={() => setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))} className="absolute top-3 right-3 rounded-xl bg-[#060B14]/80 text-[#EAF2FF] p-2 hover:bg-[#121B2E] cursor-pointer border border-[#2A3A58]" aria-label="Switch camera">
                  <SwitchCamera className="w-4 h-4" />
                </button>
              )}

              {isScanning && (
                <div className="absolute inset-0 bg-[#0B1220]/45 flex items-center justify-center">
                  <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-[#3DD6A3]/20 to-transparent animate-scanline" />
                  <div className="rounded-full bg-[#060B14]/90 text-[#3DD6A3] px-4 py-2 text-xs font-bold flex items-center gap-2 shadow-lg font-mono border border-[#3DD6A3]/30">
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" /> AI detecting space & chores...
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
              {cameraStatus === 'active' && (
                <button type="button" onClick={handleCaptureLive} disabled={isScanning} className="col-span-2 sm:flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#3DD6A3] hover:bg-[#2FC492] text-[#062016] px-4 py-2.5 text-sm font-bold shadow-sm cursor-pointer disabled:opacity-50">
                  <ScanLine className="w-4 h-4" />{capturedFrames.length === 0 ? 'Scan with AI' : 'Scan Another Angle'}
                </button>
              )}
              <input ref={phoneCameraInputRef} type="file" accept="image/*" capture="environment" onChange={handleImageFile} className="hidden" />
              <button type="button" onClick={() => phoneCameraInputRef.current?.click()} disabled={isScanning} className="min-h-[48px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#18233A] hover:bg-[#1E2C47] border border-[#2A3A58] text-[#EAF2FF] px-3.5 py-2.5 text-xs font-semibold cursor-pointer">
                <Camera className="w-4 h-4 text-[#3DD6A3]" />Phone Camera
              </button>
              <input ref={fileInputRef} type="file" accept="image/*" onChange={handleImageFile} className="hidden" />
              <button type="button" onClick={() => fileInputRef.current?.click()} disabled={isScanning} className="min-h-[48px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#18233A] hover:bg-[#1E2C47] border border-[#2A3A58] px-3.5 py-2.5 text-xs font-semibold text-[#EAF2FF] cursor-pointer">
                <Upload className="w-4 h-4 text-[#9FB0CC]" />Upload Photo
              </button>
            </div>

            <div className="rounded-xl bg-[#0F1728] border border-[#26324A] p-2.5 space-y-1.5">
              <p className="text-[11px] font-semibold text-[#9FB0CC]">No camera? Try a sample space:</p>
              <div className="flex flex-wrap gap-1.5">
                {[{ id: 'computer-lab', label: 'Sample Computer Lab' }, { id: 'study-office', label: 'Sample Study' }, { id: 'bedroom', label: 'Sample Bedroom' }].map((preset) => (
                  <button key={preset.id} type="button" onClick={() => handleSamplePreset(preset.id)} className="rounded-lg border border-[#2A3A58] bg-[#18233A] hover:bg-[#1E2C47] px-2.5 py-1.5 text-[11px] font-semibold text-[#C9D7EE] cursor-pointer">{preset.label}</button>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 flex flex-col justify-between space-y-3.5">
            <div className="rounded-2xl bg-[#0F1728] border border-[#26324A] p-3.5 space-y-3">
              <label className="block">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#9FB0CC] inline-flex items-center gap-1.5"><User className="w-3.5 h-3.5" /> Your username (for your rank)</span>
                <input value={playerName} onChange={(e) => setPlayerName(e.target.value)} maxLength={22} placeholder="e.g. Alex" className="mt-1.5 w-full rounded-xl border border-[#2A3A58] bg-[#121B2E] px-3.5 py-2.5 text-sm text-[#EAF2FF] placeholder:text-[#6F82A3] focus:outline-none focus:border-[#3DD6A3]" />
              </label>

              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#9FB0CC]">AI Detected Environment</span>
                {roomPreview && <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#3DD6A3] font-mono"><CheckCircle2 className="w-3.5 h-3.5" />{roomPreview.detectionConfidence}% conf</span>}
              </div>

              <div className="grid grid-cols-2 gap-2">
                {ENVIRONMENT_LIST.map((env) => {
                  const Icon = ENV_ICONS[env.id] || Monitor;
                  const active = (selectedEnvId || roomPreview?.environmentId) === env.id;
                  return (
                    <button key={env.id} type="button" onClick={() => setSelectedEnvId(env.id)} className={`rounded-xl border p-2.5 text-left transition-all cursor-pointer flex items-center gap-2 ${active ? 'bg-[#3DD6A3]/15 text-[#EAF2FF] border-[#3DD6A3]/50' : 'bg-[#121B2E] text-[#C9D7EE] border-[#2A3A58] hover:border-[#4A6A8A]'}`}>
                      <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#3DD6A3]' : 'text-[#9FB0CC]'}`} />
                      <span className="text-xs font-bold truncate">{env.name}</span>
                    </button>
                  );
                })}
              </div>

              {roomPreview ? (
                <>
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div className="space-y-1">
                      <p className="text-[11px] font-semibold text-[#9FB0CC]">AI-picked palette (from scan)</p>
                      <div className="flex gap-1.5">
                        {[roomPreview.wallColor, roomPreview.floorColor, roomPreview.rugColor, roomPreview.accentColor].map((color, idx) => (
                          <span key={idx} className="h-6 flex-1 rounded-lg border border-white/10" style={{ backgroundColor: color }} />
                        ))}
                      </div>
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] font-semibold"><span className="text-[#9FB0CC]">AI mess signal</span><span className="text-[#EAF2FF] font-mono">{roomPreview.clutterScore}%</span></div>
                      <div className="h-2.5 rounded-full bg-[#1D2A40] overflow-hidden mt-1.5"><div className="h-full rounded-full bg-gradient-to-r from-[#F6C35C] to-[#FF7A7A]" style={{ width: `${roomPreview.clutterScore}%` }} /></div>
                    </div>
                  </div>

                  <div className="space-y-1.5 pt-1">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#9FB0CC] inline-flex items-center gap-1"><ListOrdered className="w-3.5 h-3.5" /> AI-detected chores (priority order)</p>
                    <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                      {roomPreview.prioritizedTasks.map((t) => (
                        <div key={t.id} className={`rounded-xl border px-2.5 py-2 flex items-center justify-between gap-2 text-xs ${t.aiNeedsAttention ? 'bg-[#2A1E14] border-[#7A5A2A]' : 'bg-[#10241C] border-[#2A5A46]'}`}>
                          <div className="min-w-0">
                            <p className="font-bold text-[#EAF2FF] truncate">#{t.priorityRank} {t.title}</p>
                            <p className="text-[10px] text-[#9FB0CC] truncate">{t.priorityReason}</p>
                          </div>
                          <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold font-mono ${t.aiNeedsAttention ? 'bg-[#F6C35C]/20 text-[#F6C35C]' : 'bg-[#3DD6A3]/15 text-[#3DD6A3]'}`}>{t.aiNeedsAttention ? 'needs care' : 'looks ok'}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <div className="py-8 text-center space-y-1.5">
                  <p className="text-sm font-semibold text-[#EAF2FF]">Scan a photo to let the AI analyze it</p>
                  <p className="text-[11px] text-[#9FB0CC]">The AI will identify the space, detect chores, and generate a matching 3D virtual world.</p>
                </div>
              )}
            </div>

            <button type="button" onClick={() => roomPreview && onConfirmRoom({ ...roomPreview, playerName: playerName.trim() })} disabled={!canBuild} className="w-full min-h-[52px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[#3DD6A3] hover:bg-[#2FC492] disabled:bg-[#2A3550] disabled:text-[#6F82A3] text-[#062016] px-5 py-3.5 text-sm font-bold shadow-lg transition-all cursor-pointer disabled:cursor-not-allowed">
              <Sparkles className="w-4 h-4" />
              {roomPreview ? `Generate ${roomPreview.environmentName} 3D World` : 'Scan a space first'}
            </button>
            {roomPreview && playerName.trim().length < 2 && <p className="text-[11px] text-[#F6C35C] text-center -mt-1">Enter a username to save your rank.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

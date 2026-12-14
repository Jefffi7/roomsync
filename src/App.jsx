import { Suspense, lazy, useEffect, useState } from 'react';
import { Hand, RotateCcw, Volume2, VolumeX, ScanLine, X } from 'lucide-react';
import { useGame } from './useGame';
import { WelcomeScreen } from './components/WelcomeScreen';
import { TaskPanel } from './components/TaskPanel';
import { CelebrationToast } from './components/CelebrationToast';
import { RoomScannerModal } from './components/RoomScannerModal';
import { LeaderboardModal } from './components/LeaderboardModal';
import { fetchLeaderboard } from './lib/api';

const World3D = lazy(() => import('./components/World3D').then((m) => ({ default: m.World3D })));

export default function App() {
  const game = useGame();
  const [hasEntered, setHasEntered] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [verifyChore, setVerifyChore] = useState(null);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [focusedObjectId, setFocusedObjectId] = useState(null);
  const [position, setPosition] = useState(null);
  const [board, setBoard] = useState(null);
  const [boardPersistent, setBoardPersistent] = useState(true);

  const userName = game.user?.name;
  const score = game.user?.score;
  function updatePosition(rows) {
    setBoard(rows);
    const i = rows.findIndex((r) => r.name === userName);
    setPosition(i >= 0 ? i + 1 : null);
  }
  // Keep the players list fresh: on entry, after each score change, and every 30 s.
  useEffect(() => {
    if (!hasEntered || !userName) return undefined;
    const load = () =>
      fetchLeaderboard()
        .then((d) => {
          updatePosition(d.leaderboard);
          setBoardPersistent(d.persistent);
        })
        .catch(() => {});
    load();
    const timer = setInterval(load, 30000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasEntered, userName, score]);

  if (!hasEntered || !game.user) {
    return (
      <WelcomeScreen
        user={game.user}
        hasRoom={Boolean(game.scan)}
        pendingCount={game.chores.filter((c) => c.status === 'pending').length}
        onSetUsername={game.setUsername}
        onEnter={() => {
          setHasEntered(true);
          if (!game.scan) setScannerOpen(true);
        }}
      />
    );
  }

  const pending = game.chores.filter((c) => c.status === 'pending');
  const focusedChore = pending.find((c) => c.objectId && c.objectId === focusedObjectId);

  function openScanner(chore = null) {
    setVerifyChore(chore);
    setScannerOpen(true);
  }

  return (
    <div className="relative h-full w-full overflow-y-auto lg:overflow-hidden flex flex-col lg:flex-row">
      {/* 3D room viewport */}
      <main className="relative h-[46vh] shrink-0 lg:h-auto lg:flex-1 w-full overflow-hidden">
        <CelebrationToast toast={game.toast} onDismiss={game.dismissToast} />

        <Suspense fallback={<div className="h-full grid place-items-center text-muted font-bold">Loading 3D world…</div>}>
          <World3D scan={game.scan} chores={game.chores} selectedId={focusedObjectId} onSelect={setFocusedObjectId} />
        </Suspense>

        {/* Floating brand + controls */}
        <div className="pointer-events-none absolute top-3 left-3 right-3 z-10 flex items-center justify-between gap-2" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
          <div className="pointer-events-auto card !rounded-2xl !shadow-hard-sm px-3.5 py-1.5 inline-flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full border-2 border-ink bg-lime" />
            <span className="text-base font-extrabold tracking-tight">Room<span className="text-pop">Sync</span></span>
          </div>
          <div className="pointer-events-auto flex items-center gap-2">
            <button type="button" onClick={() => openScanner()} className="btn bg-lime px-3 py-2 text-xs" title="Scan your room">
              <ScanLine className="w-4 h-4" /> <span>Scan Room</span>
            </button>
            <button type="button" onClick={game.toggleMute} className="btn bg-card p-2" aria-label={game.muted ? 'Unmute sound effects' : 'Mute sound effects'}>
              {game.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Floating hint */}
        <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-10 flex items-end justify-between gap-3">
          {focusedChore ? (
            <div className="pointer-events-auto card !rounded-2xl !shadow-hard-sm !bg-ink text-paper px-3.5 py-2 text-xs font-bold inline-flex items-center gap-2">
              <Hand className="w-4 h-4 text-lime shrink-0" />
              <span>{focusedChore.title} · +{focusedChore.points} pts</span>
              <button type="button" onClick={() => openScanner(focusedChore)} className="btn bg-lime text-ink px-2 py-1 text-[11px] ml-1">Verify</button>
            </div>
          ) : game.scan ? (
            <div className="card !rounded-full !shadow-hard-sm px-3 py-1.5 text-[11px] font-bold">
              {pending.length ? `${pending.length} chore${pending.length === 1 ? '' : 's'} glowing · tap one` : 'All synced ✨'} · {game.scan.cleanliness}% clean
            </div>
          ) : (
            <span />
          )}
          {game.scan && (
            <button
              type="button"
              onClick={() => { if (confirm('Start a new room? Your current chores will be cleared (your score stays).')) game.resetRoom(); }}
              className="pointer-events-auto lg:hidden btn bg-card px-2.5 py-1.5 text-[11px]"
            >
              <RotateCcw className="w-3 h-3" /> New
            </button>
          )}
        </div>
      </main>

      <TaskPanel
        user={game.user}
        scan={game.scan}
        chores={game.chores}
        position={position}
        board={board}
        boardPersistent={boardPersistent}
        focusedObjectId={focusedObjectId}
        onFocusObject={setFocusedObjectId}
        onOpenScanner={() => openScanner()}
        onVerifyChore={(c) => openScanner(c)}
        onOpenLeaderboard={() => setLeaderboardOpen(true)}
        onSetUsername={game.setUsername}
        onReset={() => { if (confirm('Start a new room? Your current chores will be cleared (your score stays).')) game.resetRoom(); }}
      />

      <RoomScannerModal
        isOpen={scannerOpen}
        canDismiss
        busy={game.busy}
        focusChore={verifyChore}
        user={game.user}
        onSetUsername={game.setUsername}
        onScan={game.scanPhoto}
        onClose={() => { setScannerOpen(false); setVerifyChore(null); }}
      />

      <LeaderboardModal isOpen={leaderboardOpen} onClose={() => setLeaderboardOpen(false)} user={game.user} onBoard={updatePosition} />

      {game.error && (
        <div className="fixed top-3 inset-x-3 z-[60] flex justify-center" style={{ top: 'max(0.75rem, env(safe-area-inset-top))' }}>
          <div className="card !bg-pop max-w-md w-full p-3 flex items-start gap-2 animate-pop-in">
            <p className="flex-1 text-sm font-bold">{game.error}</p>
            <button type="button" onClick={() => game.setError(null)} aria-label="Dismiss error"><X className="w-4 h-4" /></button>
          </div>
        </div>
      )}
    </div>
  );
}

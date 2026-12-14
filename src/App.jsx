import { Suspense, lazy, useEffect, useState } from 'react';
import { Hand, Volume2, VolumeX, ScanLine, X } from 'lucide-react';
import { useGame } from './useGame';
import { WelcomeScreen } from './components/WelcomeScreen';
import { TaskPanel } from './components/TaskPanel';
import { CelebrationToast } from './components/CelebrationToast';
import { RoomScannerModal } from './components/RoomScannerModal';
import { LeaderboardModal } from './components/LeaderboardModal';
import { CatLoader } from './components/CatLoader';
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
  const [, setBoardPersistent] = useState(true);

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
      <main className="relative h-[52vh] shrink-0 lg:h-auto lg:flex-1 w-full overflow-hidden">
        <CelebrationToast toast={game.toast} onDismiss={game.dismissToast} />

        <Suspense fallback={<div className="h-full grid place-items-center"><CatLoader label="Tidying up…" compact /></div>}>
          <World3D scan={game.scan} chores={game.chores} selectedId={focusedObjectId} onSelect={setFocusedObjectId} />
        </Suspense>

        {/* Floating glass pill bar */}
        <div className="pointer-events-none absolute top-3 left-3 right-3 z-10" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
          <div className="pointer-events-auto glass !rounded-full pl-2 pr-1.5 py-1.5 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 pl-1">
              <img src="/logo.png" alt="" className="w-8 h-8" />
              <span className="font-display text-xl">RoomSync</span>
            </span>
            <span className="flex items-center gap-1.5">
              <button type="button" onClick={game.toggleMute} className="btn bg-card w-10 h-10" aria-label={game.muted ? 'Unmute sound effects' : 'Mute sound effects'}>
                {game.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <button type="button" onClick={() => openScanner()} className="btn bg-pop h-10 px-4 text-sm" title="Scan your room">
                <ScanLine className="w-4 h-4" /> Scan
              </button>
            </span>
          </div>
        </div>

        {/* Floating hint */}
        <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-10 flex justify-center">
          {focusedChore ? (
            <div className="pointer-events-auto glass !rounded-full pl-4 pr-1.5 py-1.5 text-sm inline-flex items-center gap-3 max-w-full">
              <span className="truncate">{focusedChore.title}</span>
              <button type="button" onClick={() => openScanner(focusedChore)} className="btn bg-pop px-3.5 py-2 text-xs shrink-0">
                <Hand className="w-3.5 h-3.5" /> +{focusedChore.points}
              </button>
            </div>
          ) : game.scan ? (
            <div className="glass !rounded-full px-4 py-2 text-xs text-muted">
              {pending.length ? <><span className="text-lime">{pending.length}</span> glowing · tap one</> : 'All synced ✦'}
            </div>
          ) : null}
        </div>
      </main>

      <TaskPanel
        user={game.user}
        scan={game.scan}
        chores={game.chores}
        position={position}
        board={board}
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
        onScan={game.scanPhoto}
        onClose={() => { setScannerOpen(false); setVerifyChore(null); }}
      />

      <LeaderboardModal isOpen={leaderboardOpen} onClose={() => setLeaderboardOpen(false)} user={game.user} onBoard={updatePosition} />

      {game.error && (
        <div className="fixed top-3 inset-x-3 z-[60] flex justify-center" style={{ top: 'max(0.75rem, env(safe-area-inset-top))' }}>
          <div className="bg-pop rounded-full max-w-md w-full pl-5 pr-3 py-3 flex items-center gap-2 animate-pop-in">
            <p className="flex-1 text-sm">{game.error}</p>
            <button type="button" onClick={() => game.setError(null)} aria-label="Dismiss error"><X className="w-4 h-4" /></button>
          </div>
        </div>
      )}
    </div>
  );
}

import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { rankFor } from '../lib/ranks';

export function WelcomeScreen({ user, hasRoom, pendingCount, onEnter, onSetUsername }) {
  const [nameInput, setNameInput] = useState(user?.name ?? '');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const rank = rankFor(user?.score || 0);

  const handleStart = async (e) => {
    e.preventDefault();
    const name = nameInput.trim();
    if (name.length < 3) {
      setError('At least 3 characters.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onSetUsername(name);
      onEnter();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative min-h-full w-full overflow-hidden flex flex-col">
      <div className="glow-bg w-[70vw] h-[70vw] max-w-[640px] max-h-[640px] -top-40 -right-40 bg-[#8b7bff]" />
      <div className="glow-bg w-[60vw] h-[60vw] max-w-[520px] max-h-[520px] -bottom-48 -left-40 bg-[#ff31ab] !opacity-30" />

      {/* glass pill header */}
      <header className="relative z-10 mx-3 sm:mx-6 mt-3 sm:mt-5 glass !rounded-full pl-3 pr-2 py-2 flex items-center justify-between">
        <span className="inline-flex items-center gap-2.5">
          <img src="/logo.png" alt="" className="w-9 h-9" />
          <span className="font-display text-2xl">RoomSync</span>
        </span>
        {user && (
          <span className="rounded-full bg-white text-black px-3.5 py-1.5 text-sm font-semibold font-mono">
            {rank.emoji} {user.score || 0}
          </span>
        )}
      </header>

      <main className="relative z-10 flex-1 w-full max-w-5xl mx-auto px-5 sm:px-8 py-8 grid lg:grid-cols-2 gap-10 items-center">
        <form onSubmit={handleStart} className="space-y-7 order-2 lg:order-1">
          <h1 className="text-[4.6rem] sm:text-8xl">
            Snap.
            <br />
            Clean.
            <br />
            <span className="text-lime">Rank up.</span>
          </h1>
          <p className="text-xl text-muted max-w-sm italic">Your room becomes a 3D game. AI scores every clean-up.</p>

          <div className="space-y-3 max-w-md">
            <input
              id="player-name-input"
              type="text"
              aria-label="Username"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              maxLength={20}
              autoComplete="off"
              placeholder="Pick a username"
              className="w-full glass !rounded-full px-6 py-4 text-base outline-none placeholder:text-muted focus:border-white/30"
            />
            <button type="submit" disabled={busy} className="pill-cta w-full">
              <span>{busy ? 'Checking…' : hasRoom ? 'Back to my room' : 'Scan my room'}</span>
              <span className="arrow"><ArrowRight className="w-5 h-5" /></span>
            </button>
            {error && <p className="text-sm text-pop px-2">{error}</p>}
            {hasRoom && pendingCount > 0 && (
              <p className="text-sm text-muted px-2">
                <span className="text-lime">{pendingCount}</span> task{pendingCount === 1 ? '' : 's'} waiting
              </p>
            )}
          </div>
        </form>

        <div className="order-1 lg:order-2 flex items-center justify-center py-2">
          <img src="/logo.png" alt="RoomSync logo" className="w-48 h-48 sm:w-80 sm:h-80 logo-hero" />
        </div>
      </main>
    </div>
  );
}

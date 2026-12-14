import { useCallback, useEffect, useRef, useState } from 'react';
import { analyzeRoom, prepareImage, registerUser } from './lib/api';
import { getSoundMuted, playRankUp, playRejected, playVerifiedSuccess, setSoundMuted } from './lib/sound';
import { rankFor } from './lib/ranks';

const KEY = 'roomsync.v2';

function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {};
  } catch {
    return {};
  }
}

export function useGame() {
  const [state, setState] = useState(() => ({ user: null, scan: null, chores: [], photo: null, history: [], ...load() }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);
  const [muted, setMuted] = useState(getSoundMuted());
  const toastTimer = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      // storage full: drop the photo and keep the rest
      localStorage.setItem(KEY, JSON.stringify({ ...state, photo: null }));
    }
  }, [state]);

  const showToast = useCallback((t) => {
    clearTimeout(toastTimer.current);
    setToast({ ...t, id: Date.now() });
    toastTimer.current = setTimeout(() => setToast(null), 5000);
  }, []);

  const toggleMute = useCallback(() => {
    setMuted((m) => {
      setSoundMuted(!m);
      return !m;
    });
  }, []);

  /** Claims (or renames to) a username. Throws with a readable message if it's taken. */
  const setUsername = useCallback(async (name) => {
    const clean = name.trim();
    if (state.user && clean === state.user.name) return state.user;
    const { user } = await registerUser(clean, state.user?.id);
    setState((s) => ({ ...s, user: { ...s.user, ...user } }));
    return user;
  }, [state.user]);

  /** Sends one photo (File/Blob) to the AI. Updates the 3D world and returns the result, or null on error. */
  const scanPhoto = useCallback(async (file) => {
    if (!state.user) return null;
    setBusy(true);
    setError(null);
    try {
      const img = await prepareImage(file);
      const pending = state.chores.filter((c) => c.status === 'pending');
      const payload = { userId: state.user.id, userName: state.user.name, image: img.base64, mediaType: img.mediaType, previousChores: pending };
      let result;
      try {
        result = await analyzeRoom(payload);
      } catch (err) {
        if (err.status !== 401) throw err;
        await registerUser(state.user.name, state.user.id);
        result = await analyzeRoom(payload);
      }
      const newChores = result.chores.filter((c) => c.status === 'pending' && !pending.some((p) => p.id === c.id));
      const oldRank = rankFor(state.user.score || 0);
      const newRank = rankFor(result.user?.score || 0);
      setState((s) => ({
        ...s,
        user: result.user ? { ...s.user, ...result.user } : s.user,
        scan: result.scan,
        chores: result.chores,
        photo: img.thumb,
        history: [...s.history, { at: result.scan.at, points: result.reward.points, cleanliness: result.scan.cleanliness }].slice(-30),
      }));
      if (newRank.level > oldRank.level) {
        playRankUp();
        showToast({ type: 'celebration', title: `Rank up! ${newRank.emoji} ${newRank.name}`, message: `+${result.reward.points} points from this scan.` });
      } else if (result.reward.completed.length) {
        playVerifiedSuccess();
        showToast({
          type: 'celebration',
          title: `+${result.reward.points} points!`,
          message: `AI confirmed: ${result.reward.completed.map((c) => c.title).join(', ')}.`,
        });
      } else {
        showToast({
          type: 'info',
          title: result.reward.points ? `+${result.reward.points} points` : 'Room scanned',
          message: newChores.length ? `The AI spotted ${newChores.length} chore${newChores.length === 1 ? '' : 's'}.` : result.scan.summary,
        });
      }
      return { ...result, newChores, thumb: img.thumb };
    } catch (err) {
      playRejected();
      setError(err.message || 'Something went wrong.');
      return null;
    } finally {
      setBusy(false);
    }
  }, [state.user, state.chores, showToast]);

  const resetRoom = useCallback(() => {
    setState((s) => ({ ...s, scan: null, chores: [], photo: null }));
  }, []);

  return {
    ...state,
    busy,
    error,
    setError,
    toast,
    dismissToast: () => setToast(null),
    muted,
    toggleMute,
    setUsername,
    scanPhoto,
    resetRoom,
  };
}

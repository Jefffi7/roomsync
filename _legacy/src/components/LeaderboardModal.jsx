import { useState } from 'react';
import { Trophy, UserPlus, Flame, ShieldCheck, X, Check, Edit3 } from 'lucide-react';
import { RANK_TIERS } from '../data/ranks';

export function LeaderboardModal({
  isOpen,
  onClose,
  leaderboard,
  activeUser,
  rankInfo,
  users,
  onRenameUser,
  onCreateUser,
  onSwitchUser,
}) {
  const [newPlayerName, setNewPlayerName] = useState('');
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(activeUser?.name ?? '');

  if (!isOpen) return null;

  const handleCreate = (e) => {
    e.preventDefault();
    if (!newPlayerName.trim()) return;
    onCreateUser(newPlayerName);
    setNewPlayerName('');
  };

  const handleSaveRename = (e) => {
    e.preventDefault();
    if (!draftName.trim()) return;
    onRenameUser(draftName);
    setEditingName(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#2A2724]/60 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="leaderboard-title"
    >
      <div className="w-full max-w-2xl rounded-[2rem] bg-[#FFFDF8] border border-[#E7DEC9] shadow-2xl overflow-hidden text-[#2A2724] my-auto">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#F3E9D2] via-[#FAF6EE] to-[#DCE7DC] px-6 py-4 border-b border-[#E7DEC9] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#E6C46A] text-[#2A2724] flex items-center justify-center shadow-xs">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#9D7452]">
                All-Users Rank System
              </p>
              <h2 id="leaderboard-title" className="font-display text-xl sm:text-2xl font-bold">
                Caretaker Leaderboard
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-[#6E4E37] hover:bg-[#EFE6D4] cursor-pointer"
            aria-label="Close leaderboard"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {/* Active Player Rank Card */}
          <div className="rounded-2xl bg-[#FAF6EE] border border-[#E7DEC9] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className="w-11 h-11 rounded-2xl flex items-center justify-center font-display text-lg font-bold text-[#FAF6EE]"
                  style={{ backgroundColor: rankInfo.current.accentHex }}
                >
                  {activeUser.name.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  {editingName ? (
                    <form onSubmit={handleSaveRename} className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={draftName}
                        onChange={(e) => setDraftName(e.target.value)}
                        maxLength={22}
                        className="rounded-lg border border-[#C49A76] bg-[#FFFDF8] px-2.5 py-1 text-sm font-bold text-[#2A2724] focus:outline-none"
                        autoFocus
                      />
                      <button
                        type="submit"
                        className="rounded-lg bg-[#5E8367] text-[#FAF6EE] p-1.5 cursor-pointer"
                        aria-label="Save name"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    </form>
                  ) : (
                    <div className="flex items-center gap-2">
                      <p className="text-base font-bold">{activeUser.name}</p>
                      <button
                        type="button"
                        onClick={() => {
                          setDraftName(activeUser.name);
                          setEditingName(true);
                        }}
                        className="text-[#9D7452] hover:text-[#2A2724] cursor-pointer"
                        aria-label="Rename player"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                  <div className="flex items-center gap-2 mt-0.5">
                    <span
                      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-bold ${rankInfo.current.badgeBg} ${rankInfo.current.badgeText} ${rankInfo.current.badgeBorder}`}
                    >
                      {rankInfo.current.name}
                    </span>
                    <span className="text-xs font-semibold text-[#6E4E37]">
                      {activeUser.xp} XP
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 text-xs">
                <div className="rounded-xl bg-[#FFFDF8] border border-[#EAE0CC] px-3 py-1.5 text-center">
                  <p className="font-bold text-[#2A2724] inline-flex items-center gap-1">
                    <Flame className="w-3.5 h-3.5 text-[#C47D5B]" />
                    {activeUser.bestStreak}
                  </p>
                  <p className="text-[10px] text-[#7D7267]">Best Streak</p>
                </div>
                <div className="rounded-xl bg-[#FFFDF8] border border-[#EAE0CC] px-3 py-1.5 text-center">
                  <p className="font-bold text-[#2A2724] inline-flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#5E8367]" />
                    {activeUser.verifiedTasks}
                  </p>
                  <p className="text-[10px] text-[#7D7267]">Verified</p>
                </div>
              </div>
            </div>

            {/* XP Progress bar to next tier */}
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] font-semibold text-[#6E4E37]">
                <span>{rankInfo.current.name}</span>
                <span>
                  {rankInfo.next
                    ? `${rankInfo.xpToNext} XP to ${rankInfo.next.name}`
                    : 'Max Rank Achieved!'}
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-[#E9E0CE] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${rankInfo.progressToNext}%`,
                    backgroundColor: rankInfo.current.accentHex,
                  }}
                />
              </div>
            </div>

            {/* Tier Pills */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {RANK_TIERS.map((tier) => (
                <span
                  key={tier.id}
                  className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                    rankInfo.current.id === tier.id
                      ? `${tier.badgeBg} ${tier.badgeText} ${tier.badgeBorder} ring-1 ring-[#2A2724]/20`
                      : 'bg-[#FFFDF8] text-[#8A7D6F] border-[#E7DEC9]'
                  }`}
                >
                  {tier.name} ({tier.minXp}+)
                </span>
              ))}
            </div>
          </div>

          {/* Global + Local Ranked Table */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#9D7452]">
              All Users Standings
            </h3>
            <div className="rounded-2xl border border-[#E7DEC9] overflow-hidden divide-y divide-[#EFE6D4]">
              {leaderboard.map((entry) => (
                <div
                  key={entry.id}
                  className={`px-4 py-2.5 flex items-center justify-between gap-3 text-xs sm:text-sm ${
                    entry.isCurrentUser ? 'bg-[#FFF7DF]' : 'bg-[#FFFDF8]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-6 text-center font-bold shrink-0 ${
                        entry.position === 1
                          ? 'text-[#C08B1A]'
                          : entry.position === 2
                            ? 'text-[#6A737D]'
                            : entry.position === 3
                              ? 'text-[#9D643B]'
                              : 'text-[#8C8074]'
                      }`}
                    >
                      #{entry.position}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold truncate">{entry.name}</span>
                        {entry.isCurrentUser && (
                          <span className="rounded-full bg-[#2A2724] text-[#FAF6EE] px-2 py-0.5 text-[10px] font-bold">
                            You
                          </span>
                        )}
                        {!entry.isCommunity && !entry.isCurrentUser && (
                          <button
                            type="button"
                            onClick={() => onSwitchUser(entry.id)}
                            className="rounded-full bg-[#EFE6D4] hover:bg-[#E2D3B7] px-2 py-0.5 text-[10px] font-semibold text-[#6E4E37] cursor-pointer"
                          >
                            Switch
                          </button>
                        )}
                      </div>
                      <span className="text-[11px] text-[#7D7267]">
                        {entry.rankInfo.current.name} · {entry.verifiedTasks} verified
                      </span>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="font-bold text-[#2A2724]">{entry.xp} XP</p>
                    <p className="text-[10px] text-[#7D7267]">
                      {entry.avgConfidence ? `${entry.avgConfidence}% avg match` : 'New'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Add Local Player to Compete */}
          <form
            onSubmit={handleCreate}
            className="rounded-2xl bg-[#FAF6EE] border border-[#EAE0CC] p-3.5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
          >
            <div className="flex-1">
              <input
                type="text"
                value={newPlayerName}
                onChange={(e) => setNewPlayerName(e.target.value)}
                placeholder="Add another local player / roommate to compete..."
                maxLength={22}
                className="w-full rounded-xl border border-[#DFD2B9] bg-[#FFFDF8] px-3.5 py-2 text-xs sm:text-sm text-[#2A2724] placeholder:text-[#9A8E80] focus:outline-none focus:border-[#9D7452]"
              />
            </div>
            <button
              type="submit"
              disabled={!newPlayerName.trim()}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2A2724] hover:bg-[#3E3934] disabled:bg-[#C9C3B8] text-[#FAF6EE] px-4 py-2 text-xs font-semibold cursor-pointer disabled:cursor-not-allowed"
            >
              <UserPlus className="w-3.5 h-3.5" />
              Add &amp; Play ({users.length} local)
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

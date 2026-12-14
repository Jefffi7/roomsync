import {
  Check,
  CheckCircle2,
  Hand,
  RotateCcw,
  Sparkles,
  Camera,
  Trophy,
  Flame,
  ScanLine,
  ShieldCheck,
  BedDouble,
  Shirt,
  LampDesk,
  Trash2,
  Sprout,
  Monitor,
  Cable,
  Armchair,
  BookOpen,
  Coffee,
  UtensilsCrossed,
} from 'lucide-react';
import { ProgressRing } from './ProgressRing';

const TASK_ICONS = {
  bed: BedDouble,
  clothes: Shirt,
  desk: LampDesk,
  desk_clutter: LampDesk,
  trash: Trash2,
  plant: Sprout,
  cables: Cable,
  workstations: Monitor,
  chairs: Armchair,
  bookshelf: BookOpen,
  counter: UtensilsCrossed,
  table: Coffee,
};

export function TaskPanel({
  tasks,
  taskStates,
  taskVerifications,
  roomProfile,
  activeUser,
  rankInfo,
  streakMultiplier,
  leaderboardPosition,
  completedCount,
  totalTasks,
  progressPercent,
  mood,
  nextBestTask,
  focusedTaskId,
  onStartInspection,
  onOpenScanner,
  onOpenLeaderboard,
  onFocusTask,
  onReset,
  onOpenCompletionModal,
}) {
  const moodBadgeStyle =
    mood.tone === 'peaceful'
      ? 'bg-[#DCE7DC] text-[#3F6147] border-[#B6CFB8]'
      : mood.tone === 'improving'
        ? 'bg-[#F8ECCB] text-[#7D5E18] border-[#E6C46A]'
        : 'bg-[#ECE6DE] text-[#5B524A] border-[#D3C9BD]';

  const nextTaskStatus = nextBestTask ? taskStates[nextBestTask.id] : null;

  return (
    <aside
      className="w-full lg:w-[400px] xl:w-[420px] shrink-0 bg-[#FFFDF8]/95 backdrop-blur-md border-t lg:border-t-0 lg:border-l border-[#E7DEC9] flex flex-col max-h-[52vh] lg:max-h-screen overflow-hidden shadow-[0_-10px_30px_rgba(42,39,36,0.06)] lg:shadow-[-12px_0_32px_rgba(42,39,36,0.06)] z-20"
      aria-label="RoomSync chores, verification, and ranks"
    >
      {/* Rank & XP Bar */}
      <div className="px-4 sm:px-5 py-3 bg-[#F6EFE1] border-b border-[#E7DEC9] flex items-center justify-between gap-2.5">
        <button
          type="button"
          onClick={onOpenLeaderboard}
          className="flex items-center gap-2.5 min-w-0 text-left group cursor-pointer"
        >
          <span
            className="w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold text-[#FAF6EE] shrink-0 shadow-xs"
            style={{ backgroundColor: rankInfo.current.accentHex }}
          >
            #{leaderboardPosition}
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-[#2A2724] truncate group-hover:underline">
                {activeUser.name}
              </span>
              <span
                className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${rankInfo.current.badgeBg} ${rankInfo.current.badgeText} ${rankInfo.current.badgeBorder}`}
              >
                {rankInfo.current.name}
              </span>
            </div>
            <div className="flex items-center gap-2 mt-0.5 text-[11px] font-semibold text-[#6E4E37]">
              <span>{activeUser.xp} XP</span>
              <span>·</span>
              <span className="inline-flex items-center gap-0.5 text-[#B55D3A]">
                <Flame className="w-3 h-3" />
                {activeUser.streak} streak (x{streakMultiplier})
              </span>
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenLeaderboard}
          className="shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-[#D8CBB0] bg-[#FFFDF8] hover:bg-[#EFE6D4] px-2.5 py-1.5 text-xs font-semibold text-[#2A2724] transition-colors cursor-pointer"
        >
          <Trophy className="w-3.5 h-3.5 text-[#D4A843]" />
          <span>Ranks</span>
        </button>
      </div>

      {/* Top Progress + Mood + Scanned Twin Status */}
      <div className="p-4 sm:p-5 border-b border-[#EFE6D4] space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <ProgressRing
              percentage={progressPercent}
              size={58}
              strokeWidth={6}
              moodTone={mood.tone}
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold uppercase tracking-wider text-[#9D7452]">
                  Room Mood
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold transition-colors ${moodBadgeStyle}`}
                >
                  {mood.tone === 'peaceful' && <Sparkles className="w-3 h-3" />}
                  {mood.label}
                </span>
              </div>
              <p className="text-xs text-[#59524A] mt-1 leading-snug">
                {completedCount}/{totalTasks} chores synced · {mood.description}
              </p>
            </div>
          </div>
        </div>

        {/* Scanned Room Palette Strip */}
        <div className="rounded-xl bg-[#FAF6EE] border border-[#EAE0CC] px-3 py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {roomProfile ? (
              <>
                <div className="flex -space-x-1 shrink-0">
                  {[roomProfile.wallColor, roomProfile.floorColor, roomProfile.accentColor].map(
                    (c, idx) => (
                      <span
                        key={idx}
                        className="w-4 h-4 rounded-full border border-white shadow-xs"
                        style={{ backgroundColor: c }}
                      />
                    )
                  )}
                </div>
                <span className="text-[11px] font-medium text-[#59524A] truncate">
                  Twin matched · {roomProfile.clutterScore}% initial clutter
                </span>
              </>
            ) : (
              <span className="text-[11px] font-medium text-[#8C6D4F] truncate">
                No room scan yet — scan surroundings to personalize 3D twin
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onOpenScanner}
            className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-[#EFE6D4] hover:bg-[#E4D6BD] px-2.5 py-1 text-[11px] font-bold text-[#6E4E37] cursor-pointer"
          >
            <ScanLine className="w-3 h-3" />
            {roomProfile ? 'Re-scan' : 'Scan Room'}
          </button>
        </div>

        {/* Next Best Action card */}
        {nextBestTask ? (
          <div
            className={`rounded-2xl border p-3.5 transition-all ${
              nextTaskStatus === 'ready_for_virtual'
                ? 'bg-[#2A2724] text-[#FAF6EE] border-[#2A2724] shadow-md'
                : 'bg-[#FAF3E3] text-[#2A2724] border-[#E8D8B5]'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-1">
              <span
                className={`text-[11px] font-bold uppercase tracking-wider ${
                  nextTaskStatus === 'ready_for_virtual' ? 'text-[#E6C46A]' : 'text-[#9D7452]'
                }`}
              >
                {nextTaskStatus === 'ready_for_virtual'
                  ? 'Camera Verified · Sync 3D Twin'
                  : 'Next Best Action'}
              </span>
              <span className="text-[11px] opacity-80 font-semibold">
                +{nextBestTask.baseXp} XP
              </span>
            </div>

            {nextTaskStatus === 'ready_for_virtual' ? (
              <div className="flex items-start gap-2.5">
                <Hand className="w-4 h-4 text-[#E6C46A] shrink-0 mt-0.5 animate-bounce" />
                <p className="text-xs sm:text-sm font-medium leading-snug">
                  {nextBestTask.virtualPrompt}
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="min-w-0">
                  <p className="text-sm font-bold truncate">{nextBestTask.title}</p>
                  <p className="text-xs text-[#6E4E37] line-clamp-2">
                    {nextBestTask.priorityReason || nextBestTask.realLifeHint}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onStartInspection(nextBestTask.id)}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2A2724] hover:bg-[#3E3934] text-[#FAF6EE] px-3 py-2.5 text-xs font-semibold transition-colors cursor-pointer min-h-[44px]"
                >
                  <Camera className="w-3.5 h-3.5 text-[#E6C46A]" />
                  <span>Scan Before &amp; After</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-2xl bg-[#DCE7DC] border border-[#B6CFB8] p-3.5 flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-[#2E4D35]">Your space is in sync!</p>
              <p className="text-xs text-[#48684F]">All tasks verified and synced in your 3D twin.</p>
            </div>
            <button
              type="button"
              onClick={onOpenCompletionModal}
              className="shrink-0 rounded-xl bg-[#5E8367] hover:bg-[#4F7258] text-[#FAF6EE] px-3 py-2 text-xs font-semibold transition-colors cursor-pointer"
            >
              View Summary
            </button>
          </div>
        )}
      </div>

      {/* Scrollable Task List */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-2.5">
        <div className="flex items-center justify-between px-0.5 mb-1">
          <h2 className="font-sans text-xs font-bold uppercase tracking-wider text-[#9D7452]">
            {roomProfile?.environmentName ? `${roomProfile.environmentName} Missions` : 'Space Missions'}
          </h2>
          <span className="text-[11px] text-[#7B7166]">Priority • Camera Proof • 3D Sync</span>
        </div>

        {tasks.map((task) => {
          const status = taskStates[task.id];
          const verification = taskVerifications?.[task.id];
          const Icon = TASK_ICONS[task.id] || Check;
          const isFocused = focusedTaskId === task.id;
          const isReady = status === 'ready_for_virtual';
          const isDone = status === 'completed';

          return (
            <div
              key={task.id}
              onMouseEnter={() => onFocusTask(task.id)}
              onMouseLeave={() => onFocusTask(null)}
              className={`group rounded-2xl border p-3.5 transition-all ${
                isDone
                  ? 'bg-[#F3F7F2] border-[#CDE0CE] opacity-95'
                  : isReady
                    ? 'bg-[#FFF9E8] border-[#E6C46A] shadow-sm ring-2 ring-[#E6C46A]/35'
                    : isFocused
                      ? 'bg-[#FAF4E8] border-[#C49A76]'
                      : 'bg-[#FAF6EE]/70 border-[#EAE0CC] hover:border-[#C49A76]'
              }`}
            >
              <div className="flex items-start gap-3">
                <div
                  className={`mt-0.5 w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                    isDone
                      ? 'bg-[#5E8367] text-[#FAF6EE]'
                      : isReady
                        ? 'bg-[#E6C46A] text-[#2A2724]'
                        : 'bg-[#EFE6D4] text-[#6E4E37]'
                  }`}
                >
                  {isDone ? (
                    <CheckCircle2 className="w-4.5 h-4.5" />
                  ) : (
                    <Icon className="w-4.5 h-4.5" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p
                      className={`text-sm font-bold truncate ${
                        isDone ? 'line-through text-[#5E8367]' : 'text-[#2A2724]'
                      }`}
                    >
                      {task.title}
                    </p>
                    <span
                      className={`text-[11px] font-semibold shrink-0 inline-flex items-center gap-1 ${
                        isDone
                          ? 'text-[#5E8367]'
                          : isReady
                            ? 'text-[#9F7314]'
                            : 'text-[#8C8074]'
                      }`}
                    >
                      {isDone ? (
                        <>
                          <ShieldCheck className="w-3 h-3" />
                          {verification?.confidence ? `${verification.confidence}%` : 'Synced'}
                        </>
                      ) : isReady ? (
                        'Tap in 3D'
                      ) : (
                        `+${task.baseXp} XP`
                      )}
                    </span>
                  </div>

                  {isDone ? (
                    <p className="text-xs text-[#57735D] mt-0.5">{task.supportMessage}</p>
                  ) : isReady ? (
                    <div className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#7A5812]">
                      <Hand className="w-3.5 h-3.5 shrink-0 animate-pulse" />
                      <span>{task.virtualPrompt}</span>
                    </div>
                  ) : (
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <p className="text-xs text-[#6B6156] line-clamp-1">{task.realLifeHint}</p>
                      <button
                        type="button"
                        onClick={() => onStartInspection(task.id)}
                        className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-[#2A2724] hover:bg-[#453F3A] active:scale-[0.98] text-[#FAF6EE] px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer"
                      >
                        <Camera className="w-3.5 h-3.5 text-[#E6C46A]" />
                        <span>Verify with Camera</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer with Reset Demo */}
      <div className="px-4 sm:px-5 py-3 border-t border-[#EFE6D4] bg-[#FAF6EE]/80 flex items-center justify-between gap-3">
        <span className="text-[11px] text-[#7D7267]">
          Click window/lamp in 3D to customize ambiance
        </span>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#DFD2B9] bg-[#FFFDF8] hover:bg-[#F2E9D8] px-3 py-1.5 text-xs font-semibold text-[#6E4E37] transition-colors cursor-pointer shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Demo
        </button>
      </div>
    </aside>
  );
}

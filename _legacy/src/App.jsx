import { useState } from 'react';
import { Sparkles, Hand, RotateCcw, Volume2, VolumeX, ScanLine } from 'lucide-react';
import { useRoomSyncState } from './hooks/useRoomSyncState';
import { WelcomeScreen } from './components/WelcomeScreen';
import { RoomScene } from './components/scene/RoomScene';
import { TaskPanel } from './components/TaskPanel';
import { CelebrationToast } from './components/CelebrationToast';
import { CompletionModal } from './components/CompletionModal';
import { RoomScannerModal } from './components/RoomScannerModal';
import { CameraInspectionModal } from './components/CameraInspectionModal';
import { LeaderboardModal } from './components/LeaderboardModal';

export default function App() {
  const [hasEntered, setHasEntered] = useState(false);

  const {
    tasks,
    environmentId,
    users,
    activeUser,
    taskStates,
    taskVerifications,
    roomProfile,
    roomControls,
    completedCount,
    totalTasks,
    progressPercent,
    allCompleted,
    mood,
    rankInfo,
    streakMultiplier,
    leaderboard,
    userLeaderboardPosition,
    nextBestTask,
    topPriorityPendingId,
    readyVirtualTasks,
    inspectingTaskId,
    setInspectingTaskId,
    showScannerModal,
    setShowScannerModal,
    showLeaderboardModal,
    setShowLeaderboardModal,
    showCompletionModal,
    setShowCompletionModal,
    toast,
    dismissToast,
    burstEvent,
    focusedTaskId,
    setFocusedTaskId,
    muted,
    toggleMute,
    renameActiveUser,
    createAndSwitchUser,
    switchUser,
    saveScannedRoom,
    openTaskInspection,
    recordFailedInspection,
    completeTaskInspection,
    interactWithVirtualObject,
    toggleLamp,
    toggleBlinds,
    resetDemo,
  } = useRoomSyncState();

  const handleEnterRoom = () => {
    setHasEntered(true);
    if (!roomProfile) {
      setShowScannerModal(true);
    }
  };

  const handleReset = () => {
    resetDemo();
    setShowScannerModal(true);
  };

  if (!hasEntered) {
    return (
      <WelcomeScreen
        onEnter={handleEnterRoom}
        activeUser={activeUser}
        rankInfo={rankInfo}
        leaderboardPosition={userLeaderboardPosition}
        completedCount={completedCount}
        totalTasks={totalTasks}
        onRenameUser={renameActiveUser}
      />
    );
  }

  const inspectingTask = inspectingTaskId ? tasks.find((t) => t.id === inspectingTaskId) ?? null : null;

  return (
    <div className="relative h-screen w-screen overflow-hidden flex flex-col lg:flex-row bg-[#FAF6EE] text-[#2A2724]">
      {/* 3D Isometric Bedroom Viewport */}
      <main className="relative flex-1 min-h-[48vh] lg:min-h-screen w-full overflow-hidden">
        <CelebrationToast toast={toast} onDismiss={dismissToast} />

        <RoomScene
          environmentId={environmentId}
          taskStates={taskStates}
          completedCount={completedCount}
          totalTasks={totalTasks}
          roomProfile={roomProfile}
          roomControls={roomControls}
          focusedTaskId={focusedTaskId}
          burstEvent={burstEvent}
          onInteract={interactWithVirtualObject}
          onToggleLamp={toggleLamp}
          onToggleBlinds={toggleBlinds}
        />

        {/* Minimal Floating Brand + Controls */}
        <div className="pointer-events-none absolute top-4 left-4 right-4 z-10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="pointer-events-auto inline-flex items-center gap-2 rounded-2xl bg-[#FFFDF8]/88 backdrop-blur-md border border-[#E7DEC9] px-3.5 py-2 shadow-sm">
              <span className="w-2.5 h-2.5 rounded-full bg-[#5E8367]" />
              <span className="font-display text-base font-bold tracking-tight text-[#2A2724]">
                RoomSync
              </span>
            </div>

            {allCompleted && !showCompletionModal && (
              <button
                type="button"
                onClick={() => setShowCompletionModal(true)}
                className="pointer-events-auto inline-flex items-center gap-1.5 rounded-2xl bg-[#5E8367] hover:bg-[#4F7258] text-[#FAF6EE] px-3.5 py-2 text-xs font-semibold shadow-sm transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#F3DE9D]" />
                <span>In Sync Summary</span>
              </button>
            )}
          </div>

          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowScannerModal(true)}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-2xl bg-[#FFFDF8]/88 backdrop-blur-md border border-[#E7DEC9] hover:bg-[#F2E9D8] px-3 py-2 text-xs font-semibold text-[#6E4E37] shadow-sm cursor-pointer"
              title="Re-scan surroundings"
            >
              <ScanLine className="w-3.5 h-3.5" />
              <span>Scan Room</span>
            </button>

            <button
              type="button"
              onClick={toggleMute}
              className="rounded-2xl bg-[#FFFDF8]/88 backdrop-blur-md border border-[#E7DEC9] hover:bg-[#F2E9D8] p-2 text-[#6E4E37] shadow-sm cursor-pointer"
              aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
              title={muted ? 'Unmute sound effects' : 'Mute sound effects'}
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Floating Quick Hint / Active Virtual Prompt */}
        <div className="pointer-events-none absolute bottom-3 left-4 right-4 z-10 flex items-end justify-between gap-3">
          {readyVirtualTasks.length > 0 ? (
            <div className="pointer-events-auto inline-flex items-center gap-2 rounded-2xl bg-[#2A2724]/92 text-[#FAF6EE] border border-[#E6C46A]/60 px-3.5 py-2 text-xs font-medium shadow-lg backdrop-blur-md">
              <Hand className="w-3.5 h-3.5 text-[#E6C46A] shrink-0 animate-pulse" />
              <span>
                Tap the glowing{' '}
                <strong className="text-[#E6C46A]">
                  {readyVirtualTasks[0].objectName.toLowerCase()}
                </strong>{' '}
                in your room to sync it
              </span>
            </div>
          ) : (
            <div className="hidden sm:inline-flex items-center gap-2 rounded-full bg-[#FFFDF8]/80 backdrop-blur-sm border border-[#E7DEC9] px-3 py-1.5 text-[11px] font-medium text-[#6E4E37]">
              <span>Drag to orbit · Scroll to zoom · Click window or objects</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleReset}
            className="pointer-events-auto lg:hidden inline-flex items-center gap-1 rounded-xl bg-[#FFFDF8]/90 border border-[#E7DEC9] px-2.5 py-1.5 text-[11px] font-semibold text-[#6E4E37] shadow-sm cursor-pointer"
            aria-label="Reset Demo"
          >
            <RotateCcw className="w-3 h-3" />
            Reset
          </button>
        </div>
      </main>

      {/* Compact Side / Bottom Task Panel */}
      <TaskPanel
        tasks={tasks}
        taskStates={taskStates}
        taskVerifications={taskVerifications}
        roomProfile={roomProfile}
        activeUser={activeUser}
        rankInfo={rankInfo}
        streakMultiplier={streakMultiplier}
        leaderboardPosition={userLeaderboardPosition}
        completedCount={completedCount}
        totalTasks={totalTasks}
        progressPercent={progressPercent}
        mood={mood}
        nextBestTask={nextBestTask}
        focusedTaskId={focusedTaskId}
        onStartInspection={openTaskInspection}
        onOpenScanner={() => setShowScannerModal(true)}
        onOpenLeaderboard={() => setShowLeaderboardModal(true)}
        onFocusTask={setFocusedTaskId}
        onReset={handleReset}
        onOpenCompletionModal={() => setShowCompletionModal(true)}
      />

      {/* Surroundings Scanner Modal */}
      <RoomScannerModal
        isOpen={showScannerModal}
        canDismiss={Boolean(roomProfile)}
        onClose={() => setShowScannerModal(false)}
        onConfirmRoom={saveScannedRoom}
      />

      {/* Real-Life Camera Task Inspection Modal */}
      <CameraInspectionModal
        task={inspectingTask}
        isTopPriority={Boolean(inspectingTask && inspectingTask.id === topPriorityPendingId)}
        streakMultiplier={streakMultiplier}
        onClose={() => setInspectingTaskId(null)}
        onVerified={completeTaskInspection}
        onRejected={recordFailedInspection}
      />

      {/* All-Users Leaderboard & Profile Switcher Modal */}
      <LeaderboardModal
        isOpen={showLeaderboardModal}
        onClose={() => setShowLeaderboardModal(false)}
        leaderboard={leaderboard}
        activeUser={activeUser}
        rankInfo={rankInfo}
        users={users}
        onRenameUser={renameActiveUser}
        onCreateUser={createAndSwitchUser}
        onSwitchUser={switchUser}
      />

      {/* All Tasks Complete Modal */}
      <CompletionModal
        isOpen={showCompletionModal}
        onClose={() => setShowCompletionModal(false)}
        onReset={handleReset}
        onOpenLeaderboard={() => setShowLeaderboardModal(true)}
        activeUser={activeUser}
        rankInfo={rankInfo}
        leaderboardPosition={userLeaderboardPosition}
      />
    </div>
  );
}

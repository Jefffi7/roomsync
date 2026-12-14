import { useCallback, useEffect, useMemo, useState } from 'react';
import { getEnvironmentConfig, getRoomMood } from '../data/environments';
import { buildRankedLeaderboard, getRankForXp } from '../data/ranks';
import { calculatePerformanceReward } from '../utils/visionAnalyzer';
import {
  playRankUp,
  playRejected,
  playTaskSync,
  playVerifiedSuccess,
  setSoundMuted,
} from '../utils/soundFx';

const STORAGE_KEY = 'roomsync_v3_state';

function createTaskStatesForEnv(tasks) {
  return Object.fromEntries(tasks.map((t) => [t.id, 'pending']));
}

function createNewUserProfile(name = 'Player 1') {
  const defaultEnv = getEnvironmentConfig('computer-lab');
  return {
    id: `user_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: name.trim() || 'Player 1',
    xp: 0,
    verifiedTasks: 0,
    streak: 0,
    bestStreak: 0,
    confidenceSum: 0,
    avgConfidence: 0,
    lastGrade: null,
    environmentId: defaultEnv.id,
    roomProfile: null,
    taskStates: createTaskStatesForEnv(defaultEnv.tasks),
    taskVerifications: {},
    roomControls: {
      lampOn: true,
      blindsOpen: true,
    },
  };
}

function loadPersistedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.users) || parsed.users.length === 0) {
      return null;
    }

    const validStates = ['pending', 'ready_for_virtual', 'completed'];
    const users = parsed.users.map((u) => {
      const envId = u.roomProfile?.environmentId || u.environmentId || 'computer-lab';
      const envTasks = u.roomProfile?.prioritizedTasks || getEnvironmentConfig(envId).tasks;
      const normalizedTasks = createTaskStatesForEnv(envTasks);
      for (const task of envTasks) {
        const val = u.taskStates?.[task.id];
        if (validStates.includes(val)) {
          normalizedTasks[task.id] = val;
        }
      }
      return {
        ...createNewUserProfile(u.name),
        ...u,
        environmentId: envId,
        taskStates: normalizedTasks,
        taskVerifications: u.taskVerifications || {},
        roomControls: {
          lampOn: u.roomControls?.lampOn ?? true,
          blindsOpen: u.roomControls?.blindsOpen ?? true,
        },
      };
    });

    const activeExists = users.some((u) => u.id === parsed.activeUserId);
    return {
      users,
      activeUserId: activeExists ? parsed.activeUserId : users[0].id,
      muted: Boolean(parsed.muted),
    };
  } catch {
    return null;
  }
}

export function useRoomSyncState() {
  const initial = useMemo(() => loadPersistedState(), []);

  const [users, setUsers] = useState(() => initial?.users ?? [createNewUserProfile('Player 1')]);
  const [activeUserId, setActiveUserId] = useState(
    () => initial?.activeUserId ?? users[0].id
  );
  const [muted, setMuted] = useState(() => initial?.muted ?? false);

  const [inspectingTaskId, setInspectingTaskId] = useState(null);
  const [showScannerModal, setShowScannerModal] = useState(false);
  const [showLeaderboardModal, setShowLeaderboardModal] = useState(false);
  const [showCompletionModal, setShowCompletionModal] = useState(false);
  const [toast, setToast] = useState(null);
  const [burstEvent, setBurstEvent] = useState(null);
  const [focusedTaskId, setFocusedTaskId] = useState(null);

  useEffect(() => {
    setSoundMuted(muted);
  }, [muted]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          users,
          activeUserId,
          muted,
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [users, activeUserId, muted]);

  const activeUser = useMemo(
    () => users.find((u) => u.id === activeUserId) ?? users[0],
    [users, activeUserId]
  );

  const roomProfile = activeUser.roomProfile;
  const environmentId = roomProfile?.environmentId || activeUser.environmentId || 'computer-lab';
  const environmentConfig = useMemo(
    () => getEnvironmentConfig(environmentId),
    [environmentId]
  );

  const tasks = useMemo(
    () => roomProfile?.prioritizedTasks || environmentConfig.tasks,
    [roomProfile?.prioritizedTasks, environmentConfig.tasks]
  );

  const taskMap = useMemo(
    () => Object.fromEntries(tasks.map((t) => [t.id, t])),
    [tasks]
  );

  const taskStates = activeUser.taskStates;
  const taskVerifications = activeUser.taskVerifications;
  const roomControls = activeUser.roomControls;

  const completedCount = useMemo(
    () => tasks.filter((t) => taskStates[t.id] === 'completed').length,
    [tasks, taskStates]
  );

  const totalTasks = tasks.length;
  const progressPercent = totalTasks > 0 ? Math.round((completedCount / totalTasks) * 100) : 0;
  const allCompleted = totalTasks > 0 && completedCount === totalTasks;
  const mood = useMemo(
    () => getRoomMood(completedCount, environmentId),
    [completedCount, environmentId]
  );

  const rankInfo = useMemo(() => getRankForXp(activeUser.xp), [activeUser.xp]);
  const leaderboard = useMemo(
    () => buildRankedLeaderboard(users, activeUser.id),
    [users, activeUser.id]
  );
  const userLeaderboardPosition = useMemo(
    () => leaderboard.find((e) => e.id === activeUser.id)?.position ?? 1,
    [leaderboard, activeUser.id]
  );

  const streakMultiplier = useMemo(() => {
    if (activeUser.streak >= 4) return 1.5;
    if (activeUser.streak >= 2) return 1.25;
    return 1.0;
  }, [activeUser.streak]);

  const nextBestTask = useMemo(() => {
    const readyTask = tasks.find((t) => taskStates[t.id] === 'ready_for_virtual');
    if (readyTask) return readyTask;
    return tasks.find((t) => taskStates[t.id] === 'pending') ?? null;
  }, [tasks, taskStates]);

  const topPriorityPendingId = useMemo(
    () => tasks.find((t) => taskStates[t.id] === 'pending')?.id ?? null,
    [tasks, taskStates]
  );

  const readyVirtualTasks = useMemo(
    () => tasks.filter((t) => taskStates[t.id] === 'ready_for_virtual'),
    [tasks, taskStates]
  );

  const showToast = useCallback((payload) => {
    setToast({
      id: Date.now() + Math.random(),
      ...payload,
    });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => {
      setToast(null);
    }, 4800);
    return () => clearTimeout(timer);
  }, [toast]);

  const updateActiveUser = useCallback(
    (updater) => {
      setUsers((prev) =>
        prev.map((u) => (u.id === activeUser.id ? updater(u) : u))
      );
    },
    [activeUser.id]
  );

  const renameActiveUser = useCallback(
    (newName) => {
      const cleaned = newName.trim().slice(0, 22);
      if (!cleaned) return;
      updateActiveUser((u) => ({ ...u, name: cleaned }));
    },
    [updateActiveUser]
  );

  const createAndSwitchUser = useCallback(
    (name) => {
      const fresh = createNewUserProfile(name);
      setUsers((prev) => [...prev, fresh]);
      setActiveUserId(fresh.id);
      setShowCompletionModal(false);
      setShowLeaderboardModal(false);
      setShowScannerModal(true);
      showToast({
        type: 'info',
        title: `Switched to ${fresh.name}`,
        message: 'Scan your real surroundings to build your virtual environment!',
      });
    },
    [showToast]
  );

  const switchUser = useCallback(
    (userId) => {
      setActiveUserId(userId);
      setShowCompletionModal(false);
      setShowLeaderboardModal(false);
      const target = users.find((u) => u.id === userId);
      if (target) {
        showToast({
          type: 'info',
          title: `Welcome back, ${target.name}`,
          message: `${target.xp} XP Â· ${getRankForXp(target.xp).current.name}`,
        });
      }
    },
    [users, showToast]
  );

  const saveScannedRoom = useCallback(
    (profile) => {
      const envTasks = profile.prioritizedTasks || getEnvironmentConfig(profile.environmentId).tasks;
      updateActiveUser((u) => ({
        ...u,
        environmentId: profile.environmentId,
        roomProfile: profile,
        taskStates: createTaskStatesForEnv(envTasks),
        taskVerifications: {},
        xp: u.roomProfile ? u.xp : u.xp + 25,
      }));
      setShowScannerModal(false);
      playVerifiedSuccess();
      const firstTask = envTasks[0];
      showToast({
        type: 'celebration',
        title: `${profile.environmentName} Cloned!`,
        message: firstTask
          ? `Priority #1: "${firstTask.title}" (${firstTask.priorityReason}).`
          : 'Your 3D twin is ready.',
      });
    },
    [updateActiveUser, showToast]
  );

  const openTaskInspection = useCallback((taskId) => {
    setInspectingTaskId(taskId);
    setFocusedTaskId(taskId);
  }, []);

  const recordFailedInspection = useCallback(
    (reason) => {
      playRejected();
      updateActiveUser((u) => ({
        ...u,
        streak: 0,
      }));
      showToast({
        type: 'reminder',
        title: 'Camera Verification Rejected',
        message: reason,
      });
    },
    [updateActiveUser, showToast]
  );

  const completeTaskInspection = useCallback(
    (taskId, verificationResult) => {
      const task = taskMap[taskId];
      if (!task) return;

      const isTopPriority = topPriorityPendingId === taskId;
      const reward = calculatePerformanceReward(
        task,
        verificationResult,
        streakMultiplier,
        isTopPriority
      );

      const previousRank = getRankForXp(activeUser.xp).current.id;
      const newTotalXp = activeUser.xp + reward.totalXp;
      const nextRank = getRankForXp(newTotalXp).current;

      updateActiveUser((u) => {
        const nextStreak = reward.isPracticeMode ? u.streak : u.streak + 1;
        const nextVerifiedCount = u.verifiedTasks + 1;
        const conf = verificationResult.confidence || 75;
        const nextConfSum = u.confidenceSum + conf;
        const aiPoints = verificationResult.aiPoints || reward.aiPoints || 0;
        return {
          ...u,
          xp: u.xp + reward.totalXp,
          aiScore: (u.aiScore || 0) + aiPoints,
          streak: nextStreak,
          bestStreak: Math.max(u.bestStreak, nextStreak),
          verifiedTasks: nextVerifiedCount,
          confidenceSum: nextConfSum,
          avgConfidence: Math.round(nextConfSum / nextVerifiedCount),
          lastGrade: reward.grade,
          taskStates: {
            ...u.taskStates,
            [taskId]: 'ready_for_virtual',
          },
          taskVerifications: {
            ...u.taskVerifications,
            [taskId]: {
              ...verificationResult,
              reward,
              verifiedAt: new Date().toISOString(),
            },
          },
        };
      });

      setInspectingTaskId(null);
      setFocusedTaskId(taskId);
      playVerifiedSuccess();

      if (nextRank.id !== previousRank) {
        setTimeout(() => playRankUp(), 320);
        showToast({
          type: 'celebration',
          title: `Grade ${reward.grade} Â· Rank Up: ${nextRank.name}! (+${reward.totalXp} XP)`,
          message: task.virtualPrompt,
        });
      } else {
        showToast({
          type: 'instruction',
          title: `AI Verified - Grade ${reward.grade} (+${reward.totalXp} XP)`,
          message: task.virtualPrompt,
        });
      }
    },
    [taskMap, topPriorityPendingId, streakMultiplier, activeUser.xp, updateActiveUser, showToast]
  );

  const interactWithVirtualObject = useCallback(
    (taskId) => {
      const task = taskMap[taskId];
      if (!task) return;

      const currentStatus = taskStates[taskId];

      if (currentStatus === 'pending') {
        setFocusedTaskId(taskId);
        setInspectingTaskId(taskId);
        showToast({
          type: 'reminder',
          title: `Inspect "${task.title}" with your camera first`,
          message: 'Prove the real-world change before syncing your 3D clone.',
        });
        return;
      }

      if (currentStatus === 'completed') {
        showToast({
          type: 'info',
          title: `${task.objectName} is already synced`,
          message: 'Looking sharp and cared for.',
        });
        return;
      }

      const syncBonusXp = 25;
      const previousRank = getRankForXp(activeUser.xp).current.id;
      const nextRank = getRankForXp(activeUser.xp + syncBonusXp).current;

      const nextTaskStates = {
        ...taskStates,
        [taskId]: 'completed',
      };

      updateActiveUser((u) => ({
        ...u,
        xp: u.xp + syncBonusXp,
        taskStates: nextTaskStates,
      }));

      setFocusedTaskId(null);
      playTaskSync();

      setBurstEvent({
        id: Date.now() + Math.random(),
        position: task.beaconPosition,
        taskId,
      });

      if (nextRank.id !== previousRank) {
        setTimeout(() => playRankUp(), 280);
      }

      showToast({
        type: 'celebration',
        title: `${task.title} synced! (+${syncBonusXp} Sync XP)`,
        message: task.supportMessage,
      });

      const nextCompleted = tasks.filter((t) => nextTaskStates[t.id] === 'completed').length;
      if (nextCompleted === totalTasks) {
        setTimeout(() => {
          playRankUp();
          setShowCompletionModal(true);
        }, 1150);
      }
    },
    [taskMap, taskStates, activeUser.xp, tasks, totalTasks, updateActiveUser, showToast]
  );

  const toggleLamp = useCallback(() => {
    updateActiveUser((u) => ({
      ...u,
      roomControls: { ...u.roomControls, lampOn: !u.roomControls.lampOn },
    }));
  }, [updateActiveUser]);

  const toggleBlinds = useCallback(() => {
    updateActiveUser((u) => ({
      ...u,
      roomControls: { ...u.roomControls, blindsOpen: !u.roomControls.blindsOpen },
    }));
  }, [updateActiveUser]);

  const resetDemo = useCallback(() => {
    const defaultEnv = getEnvironmentConfig('computer-lab');
    updateActiveUser((u) => ({
      ...u,
      environmentId: defaultEnv.id,
      taskStates: createTaskStatesForEnv(defaultEnv.tasks),
      taskVerifications: {},
      roomProfile: null,
      streak: 0,
    }));
    setShowCompletionModal(false);
    setInspectingTaskId(null);
    setFocusedTaskId(null);
    setBurstEvent(null);
    showToast({
      type: 'info',
      title: 'Demo reset',
      message: 'Scan any room or lab around you to generate a fresh 3D twin!',
    });
  }, [updateActiveUser, showToast]);

  return {
    tasks,
    environmentId,
    environmentConfig,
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
    dismissToast: () => setToast(null),
    burstEvent,
    focusedTaskId,
    setFocusedTaskId,
    muted,
    toggleMute: () => setMuted((m) => !m),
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
  };
}



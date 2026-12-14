import { getEnvironmentConfig } from '../data/environments';
import {
  trainRoomAI,
  extractFeatures,
  predictEnvironment,
  analyzeZonesWithAI,
  aiTaskAssessment,
  scoreFromAI,
  buildGeneratedLayout,
} from './aiModel';

const SAMPLE_SIZE = 64;

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function rgbToHex(r, g, b) {
  const toHex = (c) => clamp(Math.round(c), 0, 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function harmonizeColor(r, g, b, [tr, tg, tb], weight = 0.44) {
  return rgbToHex(
    r * weight + tr * (1 - weight),
    g * weight + tg * (1 - weight),
    b * weight + tb * (1 - weight)
  );
}

export function captureFrameFromSource(sourceEl) {
  if (!sourceEl) return null;

  const width = sourceEl.videoWidth || sourceEl.naturalWidth || sourceEl.width;
  const height = sourceEl.videoHeight || sourceEl.naturalHeight || sourceEl.height;
  if (!width || !height) return null;

  const canvas = document.createElement('canvas');
  canvas.width = SAMPLE_SIZE;
  canvas.height = SAMPLE_SIZE;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(sourceEl, 0, 0, SAMPLE_SIZE, SAMPLE_SIZE);

  const imgData = ctx.getImageData(0, 0, SAMPLE_SIZE, SAMPLE_SIZE).data;

  const thumbCanvas = document.createElement('canvas');
  thumbCanvas.width = 240;
  thumbCanvas.height = 180;
  const thumbCtx = thumbCanvas.getContext('2d');
  thumbCtx.drawImage(sourceEl, 0, 0, 240, 180);
  const thumbnailUrl = thumbCanvas.toDataURL('image/jpeg', 0.74);

  const totalPixels = SAMPLE_SIZE * SAMPLE_SIZE;
  const lumaGrid = new Float32Array(totalPixels);
  const rgbGrid = new Uint8ClampedArray(totalPixels * 3);

  let sumLuma = 0;
  let upperR = 0, upperG = 0, upperB = 0, upperCount = 0;
  let lowerR = 0, lowerG = 0, lowerB = 0, lowerCount = 0;
  let midR = 0, midG = 0, midB = 0, midCount = 0;
  let greenExcessSum = 0;
  let coolScreenPixels = 0;
  let warmWoodPixels = 0;

  for (let y = 0; y < SAMPLE_SIZE; y++) {
    for (let x = 0; x < SAMPLE_SIZE; x++) {
      const idx = y * SAMPLE_SIZE + x;
      const p = idx * 4;
      const r = imgData[p];
      const g = imgData[p + 1];
      const b = imgData[p + 2];

      rgbGrid[idx * 3] = r;
      rgbGrid[idx * 3 + 1] = g;
      rgbGrid[idx * 3 + 2] = b;

      const luma = 0.299 * r + 0.587 * g + 0.114 * b;
      lumaGrid[idx] = luma;
      sumLuma += luma;

      const greenExcess = Math.max(0, g - (r + b) * 0.52);
      greenExcessSum += greenExcess;

      if ((b >= r - 6 && luma > 135) || (Math.abs(r - g) < 16 && Math.abs(g - b) < 18 && luma > 60 && luma < 185)) {
        coolScreenPixels++;
      }
      if (r > b + 18 && g > b + 8) {
        warmWoodPixels++;
      }

      if (y < SAMPLE_SIZE * 0.36) {
        upperR += r; upperG += g; upperB += b; upperCount++;
      } else if (y > SAMPLE_SIZE * 0.66) {
        lowerR += r; lowerG += g; lowerB += b; lowerCount++;
      } else {
        midR += r; midG += g; midB += b; midCount++;
      }
    }
  }

  const avgLuma = sumLuma / totalPixels;

  let varianceSum = 0;
  for (let i = 0; i < totalPixels; i++) {
    const diff = lumaGrid[i] - avgLuma;
    varianceSum += diff * diff;
  }
  const lumaStdDev = Math.sqrt(varianceSum / totalPixels);

  let edgeSum = 0;
  let leftEdge = 0, leftN = 0;
  let centerEdge = 0, centerN = 0;
  let rightEdge = 0, rightN = 0;
  let floorEdge = 0, floorN = 0;

  for (let y = 1; y < SAMPLE_SIZE - 1; y++) {
    for (let x = 1; x < SAMPLE_SIZE - 1; x++) {
      const idx = y * SAMPLE_SIZE + x;
      const gx = Math.abs(lumaGrid[idx + 1] - lumaGrid[idx - 1]);
      const gy = Math.abs(lumaGrid[idx + SAMPLE_SIZE] - lumaGrid[idx - SAMPLE_SIZE]);
      const mag = gx + gy;
      edgeSum += mag;

      if (y > SAMPLE_SIZE * 0.65) { floorEdge += mag; floorN++; }
      else if (x < SAMPLE_SIZE * 0.33) { leftEdge += mag; leftN++; }
      else if (x > SAMPLE_SIZE * 0.66) { rightEdge += mag; rightN++; }
      else { centerEdge += mag; centerN++; }
    }
  }

  const edgeDensity = edgeSum / ((SAMPLE_SIZE - 2) * (SAMPLE_SIZE - 2));
  const normalizeZone = (sum, count) => clamp(Math.round(((sum / Math.max(1, count)) / 36) * 100), 12, 98);

  const blockMeans = [];
  const blockSize = 8;
  for (let by = 0; by < SAMPLE_SIZE; by += blockSize) {
    for (let bx = 0; bx < SAMPLE_SIZE; bx += blockSize) {
      let br = 0, bg = 0, bb = 0;
      const count = blockSize * blockSize;
      for (let dy = 0; dy < blockSize; dy++) {
        for (let dx = 0; dx < blockSize; dx++) {
          const i = ((by + dy) * SAMPLE_SIZE + (bx + dx)) * 3;
          br += rgbGrid[i]; bg += rgbGrid[i + 1]; bb += rgbGrid[i + 2];
        }
      }
      blockMeans.push([br / count, bg / count, bb / count]);
    }
  }

  return {
    thumbnailUrl,
    avgLuma,
    lumaStdDev,
    edgeDensity,
    greenRatio: greenExcessSum / totalPixels,
    screenCoolRatio: coolScreenPixels / totalPixels,
    warmRatio: warmWoodPixels / totalPixels,
    zoneClutter: {
      left: normalizeZone(leftEdge, leftN),
      center: normalizeZone(centerEdge, centerN),
      right: normalizeZone(rightEdge, rightN),
      floor: normalizeZone(floorEdge, floorN),
    },
    rgbGrid,
    blockMeans,
    upperAvg: [upperR / upperCount, upperG / upperCount, upperB / upperCount],
    midAvg: [midR / midCount, midG / midCount, midB / midCount],
    lowerAvg: [lowerR / lowerCount, lowerG / lowerCount, lowerB / lowerCount],
  };
}

export function detectEnvironmentType(frames) {
  const valid = frames.filter(Boolean);
  if (valid.length === 0) return { environmentId: 'computer-lab', confidence: 78 };
  // Train AI once and use it
  trainRoomAI();
  const avg = (fn) => valid.reduce((s, f) => s + fn(f), 0) / valid.length;
  const pseudo = {
    avgLuma: avg((f) => f.avgLuma),
    lumaStdDev: avg((f) => f.lumaStdDev),
    edgeDensity: avg((f) => f.edgeDensity),
    greenRatio: avg((f) => f.greenRatio),
    screenCoolRatio: avg((f) => f.screenCoolRatio),
    warmRatio: avg((f) => f.warmRatio),
    zoneClutter: {
      left: avg((f) => f.zoneClutter.left),
      center: avg((f) => f.zoneClutter.center),
      right: avg((f) => f.zoneClutter.right),
      floor: avg((f) => f.zoneClutter.floor),
    },
    upperAvg: [avg((f)=>f.upperAvg[0]), avg((f)=>f.upperAvg[1]), avg((f)=>f.upperAvg[2])],
    lowerAvg: [avg((f)=>f.lowerAvg[0]), avg((f)=>f.lowerAvg[1]), avg((f)=>f.lowerAvg[2])],
  };
  const features = extractFeatures(pseudo);
  const pred = predictEnvironment(features);
  return { environmentId: pred.environmentId, confidence: pred.confidence, features };
}

export function analyzeEnvironmentSurroundings(frames, options = {}) {
  const validFrames = frames.filter(Boolean);
  if (validFrames.length === 0) return null;

  trainRoomAI();
  const avg = (fn) => validFrames.reduce((sum, item) => sum + fn(item), 0) / validFrames.length;

  // Build an averaged frame for AI
  const avgFrame = {
    avgLuma: avg((f) => f.avgLuma),
    lumaStdDev: avg((f) => f.lumaStdDev),
    edgeDensity: avg((f) => f.edgeDensity),
    greenRatio: avg((f) => f.greenRatio),
    screenCoolRatio: avg((f) => f.screenCoolRatio),
    warmRatio: avg((f) => f.warmRatio),
    zoneClutter: {
      left: Math.round(avg((f) => f.zoneClutter.left)),
      center: Math.round(avg((f) => f.zoneClutter.center)),
      right: Math.round(avg((f) => f.zoneClutter.right)),
      floor: Math.round(avg((f) => f.zoneClutter.floor)),
    },
    upperAvg: [avg((f) => f.upperAvg[0]), avg((f) => f.upperAvg[1]), avg((f) => f.upperAvg[2])],
    midAvg: [avg((f) => f.midAvg[0]), avg((f) => f.midAvg[1]), avg((f) => f.midAvg[2])],
    lowerAvg: [avg((f) => f.lowerAvg[0]), avg((f) => f.lowerAvg[1]), avg((f) => f.lowerAvg[2])],
  };

  const detected = detectEnvironmentType(validFrames);
  const environmentId = options.environmentId || detected.environmentId;
  const envConfig = getEnvironmentConfig(environmentId);

  const upperR = avgFrame.upperAvg[0];
  const upperG = avgFrame.upperAvg[1];
  const upperB = avgFrame.upperAvg[2];
  const lowerR = avgFrame.lowerAvg[0];
  const lowerG = avgFrame.lowerAvg[1];
  const lowerB = avgFrame.lowerAvg[2];
  const midR = avgFrame.midAvg[0];
  const midG = avgFrame.midAvg[1];
  const midB = avgFrame.midAvg[2];

  const wallColor = harmonizeColor(upperR, upperG, upperB, envConfig.defaultColors.wall, 0.42);
  const wallSideColor = harmonizeColor(upperR * 0.92, upperG * 0.92, upperB * 0.92, envConfig.defaultColors.wall.map((c) => c - 12), 0.42);
  const floorColor = harmonizeColor(lowerR, lowerG, lowerB, envConfig.defaultColors.floor, 0.44);
  const accentColor = harmonizeColor(midR, midG, midB, envConfig.defaultColors.accent, 0.48);
  const rugColor = harmonizeColor(midR * 1.04, midG * 1.03, midB, envConfig.defaultColors.rug, 0.45);

  const clutterScore = clamp(Math.round((avgFrame.edgeDensity / 36) * 100), 18, 96);
  const brightnessScore = clamp(Math.round((avgFrame.avgLuma / 220) * 100), 12, 98);
  const detectedClutterLevel = clutterScore >= 65 ? 'heavy' : clutterScore >= 40 ? 'moderate' : 'light';

  // AI zone analysis
  const zoneAI = analyzeZonesWithAI(avgFrame);

  const prioritizedTasks = envConfig.tasks
    .map((task, idx) => {
      const z = zoneAI[task.zone] || { clutter: clutterScore, messyProbability: 0.5, needsAttention: clutterScore > 45, confidence: 70 };
      const priorityScore = Math.round((z.clutter * 0.6 + z.messyProbability * 100 * 0.6) * task.safetyWeight + (5 - idx) * 2);
      const reason = z.needsAttention
        ? `AI detected mess in ${task.zone} zone (${z.clutter}% clutter, ${Math.round(z.messyProbability * 100)}% mess signal)`
        : `${task.zone.charAt(0).toUpperCase() + task.zone.slice(1)} zone looks fairly clear (${z.clutter}% clutter)`;
      return { ...task, zoneClutter: z.clutter, aiMessProbability: z.messyProbability, aiNeedsAttention: z.needsAttention, priorityScore, priorityReason: reason };
    })
    .sort((a, b) => b.priorityScore - a.priorityScore)
    .map((task, index) => ({ ...task, priorityRank: index + 1 }));

  const layoutSpec = buildGeneratedLayout(avgFrame, environmentId, zoneAI);
  const aiScore = scoreFromAI({ zoneScores: zoneAI, tasks: prioritizedTasks, completedTaskIds: [] });

  return {
    id: `env_scan_${Date.now()}`,
    scannedAt: new Date().toISOString(),
    sourceMode: options.sourceMode || 'camera',
    environmentId,
    environmentName: envConfig.name,
    detectionConfidence: detected.confidence,
    previewThumb: validFrames[0].thumbnailUrl,
    scanThumbs: validFrames.map((f) => f.thumbnailUrl),
    wallColor,
    wallSideColor,
    floorColor,
    accentColor,
    rugColor,
    clutterScore,
    brightnessScore,
    detectedClutterLevel,
    zoneClutter: avgFrame.zoneClutter,
    zoneAI,
    prioritizedTasks,
    layoutStyle: options.layoutStyle || 'ai-generated',
    layoutSpec,
    aiScore,
    aiModel: { name: 'RoomSync Logistic AI v1', trainedOn: 'synthetic+live-features', features: 8 },
  };
}

/**
 * Single-image AI check (no before/after). Used for "scan after" verification.
 */
export function verifyTaskWithAI(task, afterFrame, roomProfile) {
  if (!afterFrame) {
    return { passed: false, confidence: 0, rejectionReason: 'No image provided. Scan the area with your camera.' };
  }
  if (afterFrame.avgLuma < 14) {
    return { passed: false, confidence: 10, rejectionReason: 'Image is too dark. Point the camera at the area with better light.' };
  }
  if (afterFrame.lumaStdDev < 5) {
    return { passed: false, confidence: 15, rejectionReason: 'Not enough detail detected. Aim at the specific area for this task.' };
  }
  trainRoomAI();
  const zoneAI = analyzeZonesWithAI(afterFrame);
  const assessment = aiTaskAssessment(task, afterFrame, zoneAI);
  return {
    passed: assessment.passed,
    confidence: assessment.confidence,
    clutterReduction: Math.max(0, 100 - (zoneAI[task.zone]?.clutter || 50)),
    changePercent: assessment.confidence,
    feedback: assessment.feedback,
    rejectionReason: assessment.passed ? null : assessment.feedback,
    aiPoints: assessment.aiPoints,
    ai: { zone: task.zone, ...zoneAI[task.zone], cleanConfidence: assessment.cleanConfidence },
  };
}

export function calculatePerformanceReward(task, verificationResult, streakMultiplier = 1, isTopPriority = false) {
  const isPractice = Boolean(verificationResult.isPracticeMode);
  if (isPractice) {
    const practiceXp = Math.round((task.baseXp || 90) * 0.4);
    return { grade: 'C', baseXp: practiceXp, qualityBonus: 0, priorityBonus: 0, totalXp: practiceXp, isPracticeMode: true };
  }

  const conf = verificationResult.confidence || 75;
  const cleanBonus = Math.round((conf - 50) * 1.4);
  const aiPoints = verificationResult.aiPoints || 0;
  const priorityBonus = isTopPriority ? 25 : 0;
  const subtotal = (task.baseXp || 90) + Math.max(0, cleanBonus) + Math.round(aiPoints * 0.25) + priorityBonus;
  const totalXp = Math.round(subtotal * streakMultiplier);

  let grade = 'B';
  if (conf >= 90 && isTopPriority) grade = 'S';
  else if (conf >= 85) grade = 'A';
  else if (conf < 65) grade = 'C';

  return { grade, baseXp: task.baseXp || 90, qualityBonus: Math.max(0, cleanBonus), priorityBonus, totalXp, isPracticeMode: false, aiPoints };
}

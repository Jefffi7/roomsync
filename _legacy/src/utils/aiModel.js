/**
 * Simple in-browser \"AI\" for room chore detection.
 * - Trains a tiny logistic-regression + softmax model on synthetic feature vectors at startup.
 * - Extracts visual features from a captured frame.
 * - Predicts environment type, messy/clean per zone, and computes a performance score.
 *
 * Lightweight (no external ML deps) so it runs on phones.
 */

const FEATURE_SIZE = 8; // [clutter, edge, brightness, warm, cool, green, contrast, topBottomDelta]
const ZONES = ['left', 'center', 'right', 'floor'];

function sigmoid(x) {
  return 1 / (1 + Math.exp(-Math.max(-20, Math.min(20, x))));
}

function dot(a, b) {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += (a[i] || 0) * (b[i] || 0);
  return s;
}

class LogisticModel {
  constructor(n = FEATURE_SIZE) {
    this.w = new Array(n).fill(0);
    this.b = 0;
  }
  predictProba(x) {
    return sigmoid(dot(this.w, x) + this.b);
  }
  train(samples, labels, epochs = 220, lr = 0.35) {
    for (let e = 0; e < epochs; e++) {
      for (let i = 0; i < samples.length; i++) {
        const x = samples[i];
        const y = labels[i];
        const p = this.predictProba(x);
        const err = y - p;
        for (let j = 0; j < this.w.length; j++) this.w[j] += lr * err * x[j];
        this.b += lr * err;
      }
    }
  }
}

class SoftmaxModel {
  constructor(classes, n = FEATURE_SIZE) {
    this.classes = classes;
    this.W = classes.map(() => new Array(n).fill(0));
    this.B = classes.map(() => 0);
  }
  predict(x) {
    const scores = this.W.map((w, i) => dot(w, x) + this.B[i]);
    const max = Math.max(...scores);
    const exps = scores.map((s) => Math.exp(s - max));
    const sum = exps.reduce((a, b) => a + b, 0) || 1;
    const probs = exps.map((v) => v / sum);
    let best = 0;
    for (let i = 1; i < probs.length; i++) if (probs[i] > probs[best]) best = i;
    return { label: this.classes[best], confidence: probs[best], probs };
  }
  train(samples, labelIdxs, epochs = 260, lr = 0.25) {
    const k = this.classes.length;
    for (let e = 0; e < epochs; e++) {
      for (let i = 0; i < samples.length; i++) {
        const x = samples[i];
        const y = labelIdxs[i];
        const scores = this.W.map((w, c) => dot(w, x) + this.B[c]);
        const max = Math.max(...scores);
        const exps = scores.map((s) => Math.exp(s - max));
        const sum = exps.reduce((a, b) => a + b, 0) || 1;
        for (let c = 0; c < k; c++) {
          const p = exps[c] / sum;
          const target = c === y ? 1 : 0;
          const grad = target - p;
          for (let j = 0; j < x.length; j++) this.W[c][j] += lr * grad * x[j];
          this.B[c] += lr * grad;
        }
      }
    }
  }
}

function makeSample(base, jitter = 0.08) {
  return base.map((v) => {
    const n = v + (Math.random() * 2 - 1) * jitter;
    return Math.max(0, Math.min(1, n));
  });
}

const ENV_CLASSES = ['computer-lab', 'study-office', 'bedroom', 'breakroom'];

function buildEnvTraining() {
  const samples = [];
  const labels = [];
  // [clutter, edge, brightness, warm, cool, green, contrast, topBottomDelta]
  const bases = {
    'computer-lab': [0.65, 0.7, 0.55, 0.2, 0.75, 0.1, 0.6, 0.15],
    'study-office': [0.5, 0.55, 0.6, 0.45, 0.45, 0.15, 0.5, 0.2],
    bedroom:        [0.55, 0.5, 0.6, 0.7, 0.2, 0.15, 0.45, 0.25],
    breakroom:      [0.45, 0.45, 0.65, 0.55, 0.25, 0.35, 0.4, 0.2],
  };
  ENV_CLASSES.forEach((cls, idx) => {
    for (let i = 0; i < 50; i++) {
      samples.push(makeSample(bases[cls], 0.12));
      labels.push(idx);
    }
  });
  return { samples, labels };
}

function buildMessyTraining() {
  const samples = [];
  const labels = [];
  for (let i = 0; i < 80; i++) {
    samples.push(makeSample([0.75, 0.75, 0.55, 0.4, 0.4, 0.15, 0.7, 0.2], 0.14)); // messy
    labels.push(1);
    samples.push(makeSample([0.25, 0.25, 0.62, 0.4, 0.4, 0.2, 0.35, 0.15], 0.12)); // clean
    labels.push(0);
  }
  return { samples, labels };
}

let envModel = null;
let messyModel = null;
let trained = false;
let trainingMeta = null;

export function trainRoomAI() {
  if (trained) return trainingMeta;
  envModel = new SoftmaxModel(ENV_CLASSES, FEATURE_SIZE);
  const env = buildEnvTraining();
  envModel.train(env.samples, env.labels);

  messyModel = new LogisticModel(FEATURE_SIZE);
  const messy = buildMessyTraining();
  messyModel.train(messy.samples, messy.labels);
  trained = true;
  trainingMeta = { trained: true, envClasses: ENV_CLASSES, sampleCount: env.samples.length + messy.samples.length, featureSize: FEATURE_SIZE };
  return trainingMeta;
}

export function isAITrained() { return trained; }
export function getTrainingMeta() { return trainingMeta; }

function clamp01(v) { return Math.max(0, Math.min(1, v)); }

export function extractFeatures(frame) {
  const brightness = clamp01((frame.avgLuma || 0) / 255);
  const edge = clamp01((frame.edgeDensity || 0) / 40);
  const clutter = clamp01((frame.edgeDensity || 0) / 36);
  const warm = clamp01(frame.warmRatio || 0);
  const cool = clamp01(frame.screenCoolRatio || 0);
  const green = clamp01((frame.greenRatio || 0) / 20);
  const contrast = clamp01((frame.lumaStdDev || 0) / 80);
  const topBottomDelta = clamp01(Math.abs((frame.upperAvg?.[0] || 0) - (frame.lowerAvg?.[0] || 0)) / 255);
  return [clutter, edge, brightness, warm, cool, green, contrast, topBottomDelta];
}

export function predictEnvironment(features) {
  if (!envModel) trainRoomAI();
  const res = envModel.predict(features);
  return { environmentId: res.label, confidence: Math.round(res.confidence * 100), probs: res.probs };
}

export function predictMessy(features) {
  if (!messyModel) trainRoomAI();
  const p = messyModel.predictProba(features);
  return { messyProbability: p, isMessy: p >= 0.5, cleanProbability: 1 - p };
}

export function analyzeZonesWithAI(frame) {
  const base = extractFeatures(frame);
  const zoneScores = {};
  ZONES.forEach((zone) => {
    const zClutter = clamp01(((frame.zoneClutter?.[zone] ?? 50) / 100));
    const zFeatures = [...base];
    zFeatures[0] = zClutter;
    zFeatures[1] = clamp01(zClutter * 1.1);
    // nudge contrast by zone clutter
    zFeatures[6] = clamp01(zFeatures[6] * 0.6 + zClutter * 0.5);
    const pred = predictMessy(zFeatures);
    zoneScores[zone] = {
      clutter: Math.round(zClutter * 100),
      messyProbability: pred.messyProbability,
      cleanProbability: pred.cleanProbability,
      needsAttention: pred.isMessy,
      confidence: Math.round((0.55 + Math.abs(pred.messyProbability - 0.5)) * 100),
    };
  });
  return zoneScores;
}

export function scoreFromAI({ zoneScores, tasks, completedTaskIds }) {
  const total = tasks.length || 1;
  const completed = completedTaskIds.length;
  let zoneBonus = 0;
  tasks.forEach((t) => {
    const zs = zoneScores[t.zone] || { messyProbability: 0.5 };
    const cleanScore = 1 - zs.messyProbability;
    zoneBonus += cleanScore * 10;
  });
  const completionBonus = (completed / total) * 100;
  const aiScore = Math.round(completionBonus * 0.7 + zoneBonus * 0.3);
  const grade = aiScore >= 90 ? 'S' : aiScore >= 80 ? 'A' : aiScore >= 65 ? 'B' : 'C';
  return { aiScore: Math.max(0, Math.min(100, aiScore)), grade, completionBonus: Math.round(completionBonus), zoneBonus: Math.round(zoneBonus) };
}

export function aiTaskAssessment(task, frame, zoneScores) {
  const z = zoneScores?.[task.zone] || { messyProbability: 0.5, clutter: 50, cleanProbability: 0.5 };
  const cleanConfidence = clamp01(z.cleanProbability ?? (1 - z.messyProbability));
  // Single-image after check: if AI sees the zone as reasonably clean, pass.
  const passed = cleanConfidence >= 0.45;
  const confidence = Math.round(50 + cleanConfidence * 45);
  const aiPoints = Math.round((task.baseXp || 80) * (0.45 + cleanConfidence * 0.75));
  return {
    passed,
    confidence,
    messyProbability: z.messyProbability,
    cleanConfidence,
    feedback: passed
      ? AI sees this area as  (clean signal %).
      : AI still detects mess here (% mess signal). Clear the  and scan again.,
    aiPoints,
  };
}

export function buildGeneratedLayout(frame, envId, zoneScores) {
  // Procedural "virtual world" spec derived from the real scan.
  const brightness = clamp01((frame.avgLuma || 128) / 255);
  const clutter = clamp01((frame.edgeDensity || 18) / 40);
  const tintShift = Math.round((brightness - 0.5) * 18);
  const itemSpread = 0.6 + clutter * 0.8;
  return {
    envId,
    brightness,
    clutter,
    tintShift,
    itemSpread,
    zones: zoneScores,
    // how many "mess props" to show per zone initially
    messCounts: {
      left: Math.max(0, Math.round((zoneScores.left?.messyProbability || 0.5) * 3)),
      center: Math.max(0, Math.round((zoneScores.center?.messyProbability || 0.5) * 3)),
      right: Math.max(0, Math.round((zoneScores.right?.messyProbability || 0.5) * 3)),
      floor: Math.max(0, Math.round((zoneScores.floor?.messyProbability || 0.5) * 4)),
    },
  };
}

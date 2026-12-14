export const TASKS = [
  {
    id: 'bed',
    order: 1,
    title: 'Make the bed',
    shortLabel: 'Bed',
    baseXp: 90,
    realLifeHint: 'Pull up the duvet and fluff your pillows.',
    cameraPrompt: 'Capture your unmade bed first, tidy it up, then scan the neat sheets.',
    beforeHint: 'Aim camera at your unmade or rumpled bed.',
    afterHint: 'Now aim at the freshly made bed to verify.',
    virtualPrompt: 'Click the messy bed in your 3D room to smooth the sheets.',
    supportMessage: 'Fresh sheets, fresh start. Your bed looks so inviting!',
    objectName: 'Bed',
    beaconPosition: [-1.55, 1.35, -1.45],
  },
  {
    id: 'clothes',
    order: 2,
    title: 'Put clothes away',
    shortLabel: 'Clothes',
    baseXp: 95,
    realLifeHint: 'Fold or hang up the clothes lying around.',
    cameraPrompt: 'Snap the clothes on your floor/chair, put them away, then scan the clear spot.',
    beforeHint: 'Aim camera at clothes lying out in your room.',
    afterHint: 'Aim at the same spot after putting clothes away.',
    virtualPrompt: 'Click the scattered clothes in your 3D room to tuck them into the wardrobe.',
    supportMessage: 'Floor cleared! Giving things a home clears mental space too.',
    objectName: 'Scattered Clothes',
    beaconPosition: [-0.45, 0.72, 1.05],
  },
  {
    id: 'desk',
    order: 3,
    title: 'Clear the desk',
    shortLabel: 'Desk',
    baseXp: 100,
    realLifeHint: 'Stack loose papers, return mugs, and tidy your workspace.',
    cameraPrompt: 'Capture your cluttered desk, tidy it up, then scan the cleared surface.',
    beforeHint: 'Aim camera at your cluttered desk or table.',
    afterHint: 'Aim at the cleared desk to verify.',
    virtualPrompt: 'Click the clutter on your 3D desk to clear your workspace.',
    supportMessage: 'Clear surface, calm focus. Ready for whatever comes next!',
    objectName: 'Desk Clutter',
    beaconPosition: [1.45, 1.48, -2.0],
  },
  {
    id: 'trash',
    order: 4,
    title: 'Take out the trash',
    shortLabel: 'Trash',
    baseXp: 85,
    realLifeHint: 'Tie up the bag and empty your bin.',
    cameraPrompt: 'Snap the full bin or trash bag, empty it, then scan the clean bin.',
    beforeHint: 'Aim camera at your full trash bin or bag.',
    afterHint: 'Aim at the emptied bin/corner to verify.',
    virtualPrompt: 'Click the trash bag beside the bin to take it out.',
    supportMessage: 'Out with the old! The air in your room already feels lighter.',
    objectName: 'Trash Bag',
    beaconPosition: [1.92, 0.92, 0.25],
  },
  {
    id: 'plant',
    order: 5,
    title: 'Water the plant',
    shortLabel: 'Plant',
    baseXp: 90,
    realLifeHint: 'Give your leafy friend a refreshing drink of water.',
    cameraPrompt: 'Snap your plant before watering, water it, then scan the refreshed plant.',
    beforeHint: 'Aim camera at your plant (or sunny corner).',
    afterHint: 'Aim after watering / misting your plant.',
    virtualPrompt: 'Click the thirsty plant in the corner to water it.',
    supportMessage: 'Look at it bloom! Care for small things brings life to the whole room.',
    objectName: 'Plant',
    beaconPosition: [2.15, 1.48, 1.85],
  },
];

export const TASK_MAP = Object.fromEntries(TASKS.map((t) => [t.id, t]));

export function getRoomMood(completedCount) {
  if (completedCount <= 1) {
    return {
      label: 'Overwhelmed',
      description: 'Things feel a bit heavy and dim. Verify one chore to shift the vibe.',
      tone: 'overwhelmed',
    };
  }
  if (completedCount <= 4) {
    return {
      label: 'Improving',
      description: 'Warmth is returning! Keep your streak alive.',
      tone: 'improving',
    };
  }
  return {
    label: 'Peaceful',
    description: 'Bright, calm, and completely in sync with your care.',
    tone: 'peaceful',
  };
}

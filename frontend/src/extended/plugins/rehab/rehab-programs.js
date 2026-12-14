const guidance = 'Choose exercises with your doctor or physical therapist.'

// Per-session guide examples. Ranges start at the low end. Reps here are
// per limb; only the session adapter converts them to OpenGym's combined count.
// A sequence includes several positions and must not use a single hold timer.
const shoulderConditioning = {
  id: 'shoulder-conditioning',
  title: 'Shoulder and rotator cuff exercises',
  url: 'https://www.orthoinfo.org/bodypart/shoulder/rotator-cuff-and-shoulder-conditioning-program/',
  guidance,
  groups: [
    {
      title: 'Stretching and mobility',
      items: [
        { number: 1, id: '6438', mode: 'reps', sets: 2, reps: 10, tracking: 'both', cue: 'Forward and back, sideways, then circles.' },
        { number: 2, id: '1793', mode: 'time', sets: 4, sec: 30, restSec: 30, tracking: 'both' },
        { number: 3, id: '90007', name: 'Passive shoulder internal rotation', mode: 'time', sets: 4, sec: 30, restSec: 30, tracking: 'both', usesStick: true },
        { number: 4, id: '9181', mode: 'time', sets: 4, sec: 30, restSec: 30, tracking: 'both', usesStick: true },
        { number: 5, id: '11374', mode: 'time', sets: 4, sec: 30, restSec: 30, tracking: 'single' },
      ],
    },
    {
      title: 'Strengthening',
      items: [
        { number: 6, id: '0988', mode: 'reps', sets: 3, reps: 8, tracking: 'single' },
        { number: 7, id: '8363', mode: 'reps', sets: 3, reps: 8, tracking: 'single' },
        { number: 8, id: '8360', mode: 'reps', sets: 3, reps: 8, tracking: 'single' },
        { number: 9, id: '8361', mode: 'reps', sets: 3, reps: 8, tracking: 'single' },
        { number: 10, id: '6757', mode: 'reps', sets: 3, reps: 8, repHold: 2, tracking: 'single' },
        { number: 11, id: '4343', mode: 'reps', sets: 3, reps: 8, repHold: 2, tracking: 'single' },
        { number: 12, id: '90008', name: 'Trapezius strengthening', mode: 'reps', sets: 3, reps: 20, tracking: 'single' },
        { number: 13, id: '90003', name: 'Prone scapular setting', mode: 'reps', sets: 1, reps: 10, repHold: 10, tracking: 'together' },
        { number: 14, id: '90009', name: 'Prone scapular retraction and protraction', mode: 'reps', sets: 2, reps: 10, tracking: 'single' },
        { number: 15, id: '0345', mode: 'reps', sets: 3, reps: 8, tracking: 'single' },
        { number: 16, id: '90010', name: 'Supine shoulder internal and external rotation', mode: 'reps', sets: 3, reps: 20, tracking: 'single' },
        { number: 17, id: '0863', mode: 'reps', sets: 2, reps: 10, tracking: 'single' },
        { number: 18, id: '90011', name: 'Weighted side-lying shoulder internal rotation', mode: 'reps', sets: 2, reps: 10, tracking: 'single', variantId: '7213' },
      ],
    },
  ],
}

const shoulderSurgery = {
  id: 'shoulder-surgery',
  title: 'Shoulder surgery exercises',
  url: 'https://www.orthoinfo.org/bodypart/shoulder/shoulder-surgery-exercise-guide/',
  guidance: 'Follow your surgical team’s guidance on which exercises to do and when to start.',
  groups: [
    {
      title: 'mobility',
      items: [
        { number: 1, id: '6438', name: 'Circular shoulder pendulum', mode: 'reps', sets: 2, reps: 10, tracking: 'single', cue: 'Count clockwise and counterclockwise circles separately.' },
        { number: 2, id: '90012', name: 'Hands-assisted shoulder raise', mode: 'reps', sets: 1, reps: 10, repHold: 10, tracking: 'together' },
        // This is the guide's stick-assisted alternative to the supported forearm slide.
        { number: 3, id: '9181', name: 'Stick-assisted shoulder external rotation', mode: 'reps', sets: 1, reps: 10, tracking: 'single', usesStick: true, cue: 'Stick-assisted option.' },
        { number: 4, id: '90013', name: 'Assisted behind-the-back shoulder rotation', mode: 'reps', sets: 1, reps: 10, tracking: 'single' },
        { number: 5, id: '90014', name: 'Finger walk up the wall', mode: 'reps', sets: 1, reps: 5, repHold: 10, tracking: 'single' },
        { number: 6, id: '90015', name: 'Active overhead shoulder raise', mode: 'reps', sets: 1, reps: 5, repHold: 10, tracking: 'single' },
        { number: 7, id: '2775', name: 'Active shoulder abduction', mode: 'reps', sets: 1, reps: 3, tracking: 'single' },
      ],
    },
    {
      title: 'isometric',
      items: [
        { number: 8, id: '90016', name: 'Isometric shoulder extension', mode: 'reps', sets: 1, reps: 5, repHold: 5, tracking: 'together' },
        // Count each hold-and-release as a rep. Timed mode would start with one long hold.
        { number: 9, id: '10126', mode: 'reps', sets: 1, reps: 10, repHold: 5, tracking: 'single' },
        { number: 10, id: '9990', mode: 'reps', sets: 1, reps: 10, repHold: 5, tracking: 'single' },
        { number: 11, id: '90017', name: 'Isometric shoulder adduction', mode: 'reps', sets: 1, reps: 10, repHold: 5, tracking: 'single' },
        { number: 12, id: '90018', name: 'Isometric shoulder abduction', mode: 'reps', sets: 1, reps: 10, repHold: 5, tracking: 'single' },
      ],
    },
    {
      title: 'Strengthening',
      items: [
        { number: 13, id: '90011', name: 'Weighted side-lying shoulder internal rotation', mode: 'reps', sets: 1, reps: 10, tracking: 'single' },
        { number: 14, id: '0863', mode: 'reps', sets: 1, reps: 10, tracking: 'single' },
      ],
    },
  ],
}

const spineConditioning = {
  id: 'spine-conditioning',
  title: 'Spine conditioning exercises',
  url: 'https://www.orthoinfo.org/bodypart/back/spine-conditioning-program/',
  guidance,
  groups: [
    {
      title: 'Stretching and mobility',
      items: [
        { number: 1, id: '3994', mode: 'reps', sets: 3, reps: 3, tracking: 'sequence', cue: 'Hold each side for 5 s before the circles.' },
        { number: 2, id: '90019', mode: 'reps', sets: 1, reps: 10, tracking: 'sequence', cue: 'Hold each of the two positions for 5 s.' },
        { number: 3, id: '90032', mode: 'reps', sets: 2, reps: 4, repHold: 30, tracking: 'both' },
        { number: 4, id: '90020', mode: 'time', sets: 10, sec: 30, restSec: 30, tracking: 'both', cue: 'First position: 5 s. Time the second position.' },
        // One repetition includes both sides followed by a double knee pull.
        { number: 5, id: '90021', mode: 'reps', sets: 3, reps: 10, tracking: 'sequence', cue: 'One round: left, right, then both. Hold each for 5 s.' },
      ],
    },
    {
      title: 'Strengthening',
      items: [
        { number: 6, id: '1241', mode: 'reps', sets: 1, reps: 5, repHold: 15, tracking: 'both' },
        { number: 7, id: '0463', mode: 'time', sets: 5, sec: 30, restSec: 30, tracking: 'together' },
        { number: 8, id: '90022', mode: 'time', sets: 5, sec: 15, tracking: 'both' },
        { number: 9, id: '2471', mode: 'reps', sets: 1, reps: 5, repHold: 15, tracking: 'together' },
        { number: 10, id: '90023', mode: 'time', sets: 5, sec: 15, tracking: 'together' },
        { number: 11, id: '0274', mode: 'reps', sets: 2, reps: 10, repHold: 2, tracking: 'together' },
      ],
    },
  ],
}

const hipConditioning = {
  id: 'hip-conditioning',
  title: 'Hip conditioning exercises',
  url: 'https://www.orthoinfo.org/bodypart/hip-thigh/hip-conditioning-program/',
  guidance,
  groups: [
    {
      title: 'Stretching and mobility',
      items: [
        { number: 1, id: '90024', mode: 'reps', sets: 2, reps: 4, repHold: 30, tracking: 'both' },
        { number: 2, id: '90032', mode: 'reps', sets: 2, reps: 4, repHold: 30, tracking: 'both' },
        // One repetition includes both sides followed by a double knee pull.
        { number: 3, id: '90021', mode: 'reps', sets: 2, reps: 4, tracking: 'sequence', cue: 'One round: left, right, then both. Hold each for 30 s.' },
        { number: 4, id: '90025', mode: 'reps', sets: 2, reps: 4, repHold: 30, tracking: 'both', holdBack: 30 },
      ],
    },
    {
      title: 'Strengthening',
      items: [
        { number: 5, id: '90034', mode: 'reps', sets: 1, reps: 8, repHold: 5, tracking: 'both', holdBack: 2 },
        { number: 6, id: '5998', mode: 'reps', sets: 1, reps: 8, repHold: 5, tracking: 'both', holdBack: 2 },
        { number: 7, id: '90026', mode: 'reps', sets: 1, reps: 8, tracking: 'both' },
        { number: 8, id: '4870', mode: 'reps', sets: 1, reps: 10, repHold: 5, tracking: 'both' },
        { number: 9, id: '90004', mode: 'reps', sets: 1, reps: 10, tracking: 'both' },
      ],
    },
  ],
}

const kneeConditioning = {
  id: 'knee-conditioning',
  title: 'Knee conditioning exercises',
  url: 'https://www.orthoinfo.org/bodypart/kneelower-leg/knee-conditioning-program/',
  guidance,
  groups: [
    {
      title: 'Stretching and mobility',
      items: [
        { number: 1, id: '1377', mode: 'reps', sets: 2, reps: 4, repHold: 30, tracking: 'single', holdBack: 30 },
        { number: 2, id: '1059', mode: 'time', sets: 2, sec: 30, tracking: 'both' },
        { number: 3, id: '90025', mode: 'time', sets: 2, sec: 30, tracking: 'both' },
      ],
    },
    {
      title: 'Strengthening',
      items: [
        { number: 4, id: '90027', mode: 'reps', sets: 3, reps: 10, repHold: 5, tracking: 'together' },
        { number: 5, id: '90033', mode: 'reps', sets: 3, reps: 10, repHold: 5, tracking: 'single' },
        { number: 6, id: '3712', mode: 'reps', sets: 2, reps: 10, tracking: 'single' },
        { number: 7, id: '90028', mode: 'reps', sets: 3, reps: 10, repHold: 5, tracking: 'single' },
        { number: 8, id: '90029', mode: 'reps', sets: 3, reps: 10, repHold: 5, tracking: 'single' },
        { number: 9, id: '90030', mode: 'reps', sets: 3, reps: 10, repHold: 5, tracking: 'single', holdBack: 2 },
        { number: 10, id: '90034', mode: 'reps', sets: 3, reps: 20, repHold: 5, tracking: 'single', holdBack: 2 },
        { number: 11, id: '5998', mode: 'reps', sets: 3, reps: 20, repHold: 5, tracking: 'single', holdBack: 2 },
        { number: 12, id: '90031', mode: 'reps', sets: 3, reps: 10, repHold: 2, tracking: 'single' },
      ],
    },
  ],
}

// Keep the guide order and link only matching catalogue exercises.
export const REHAB_SOURCES = [
  {
    name: 'AAOS · OrthoInfo',
    regions: [
      { title: 'Shoulder joint', programs: [shoulderConditioning, shoulderSurgery] },
      { title: 'Spine', programs: [spineConditioning] },
      { title: 'Hip joint', programs: [hipConditioning] },
      { title: 'Knee joint', programs: [kneeConditioning] },
    ],
  },
]

export function rehabGuidesFor(exerciseId) {
  return REHAB_SOURCES.flatMap(({ name: sourceName, regions }) => regions
    .flatMap(region => region.programs)
    .filter(program => program.groups.some(group => group.items.some(item => item.id === exerciseId)))
    .map(({ title, url }) => ({ title, url, sourceName })))
}

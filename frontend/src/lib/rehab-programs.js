const guidance = 'Choose exercises with your doctor or physical therapist.'

const shoulderConditioning = {
  id: 'shoulder-conditioning',
  title: 'Shoulder and rotator cuff exercises',
  url: 'https://www.orthoinfo.org/bodypart/shoulder/rotator-cuff-and-shoulder-conditioning-program/',
  guidance,
  groups: [
    {
      title: 'Stretching and mobility',
      items: [
        { number: 1, id: '6438', mode: 'reps' },
        { number: 2, id: '1793', mode: 'time' },
        { number: 3, id: '90007', name: 'Passive shoulder internal rotation', mode: 'time', usesStick: true },
        { number: 4, id: '9181', mode: 'time', usesStick: true },
        { number: 5, id: '11374', mode: 'time' },
      ],
    },
    {
      title: 'Strengthening',
      items: [
        { number: 6, id: '0988', mode: 'reps' },
        { number: 7, id: '8363', mode: 'reps' },
        { number: 8, id: '8360', mode: 'reps' },
        { number: 9, id: '8361', mode: 'reps' },
        { number: 10, id: '6757', mode: 'reps' },
        { number: 11, id: '4343', mode: 'reps' },
        { number: 12, id: '90008', name: 'Trapezius strengthening', mode: 'reps' },
        { number: 13, id: '90003', name: 'Prone scapular setting', mode: 'time', side: false },
        { number: 14, id: '90009', name: 'Prone scapular retraction and protraction', mode: 'reps' },
        { number: 15, id: '0345', mode: 'reps' },
        { number: 16, id: '90010', name: 'Supine shoulder internal and external rotation', mode: 'reps' },
        { number: 17, id: '0863', mode: 'reps' },
        { number: 18, id: '90011', name: 'Weighted side-lying shoulder internal rotation', mode: 'reps', variantId: '7213' },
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
        { number: 1, id: '6438', name: 'Circular shoulder pendulum', mode: 'reps' },
        { number: 2, id: '90012', name: 'Hands-assisted shoulder raise', mode: 'reps', side: false },
        // This is the guide's stick-assisted alternative to the supported forearm slide.
        { number: 3, id: '9181', name: 'Stick-assisted shoulder external rotation', mode: 'reps', usesStick: true },
        { number: 4, id: '90013', name: 'Assisted behind-the-back shoulder rotation', mode: 'reps' },
        { number: 5, id: '90014', name: 'Finger walk up the wall', mode: 'reps' },
        { number: 6, id: '90015', name: 'Active overhead shoulder raise', mode: 'reps' },
        { number: 7, id: '2775', name: 'Active shoulder abduction', mode: 'reps' },
      ],
    },
    {
      title: 'isometric',
      items: [
        { number: 8, id: '90016', name: 'Isometric shoulder extension', mode: 'reps', side: false },
        // Count each hold-and-release as a rep. Timed mode would start with one long hold.
        { number: 9, id: '10126', mode: 'reps' },
        { number: 10, id: '9990', mode: 'reps' },
        { number: 11, id: '90017', name: 'Isometric shoulder adduction', mode: 'reps' },
        { number: 12, id: '90018', name: 'Isometric shoulder abduction', mode: 'reps' },
      ],
    },
    {
      title: 'Strengthening',
      items: [
        { number: 13, id: '90011', name: 'Weighted side-lying shoulder internal rotation', mode: 'reps' },
        { number: 14, id: '0863', mode: 'reps' },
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
        { number: 1, id: '3994', mode: 'reps', side: false },
        { number: 2, id: '90019', mode: 'reps', side: false },
        { number: 3, id: '90032', mode: 'time' },
        { number: 4, id: '90020', mode: 'time' },
        // One repetition includes both sides followed by a double knee pull.
        { number: 5, id: '90021', mode: 'reps', side: false },
      ],
    },
    {
      title: 'Strengthening',
      items: [
        { number: 6, id: '1241', mode: 'reps' },
        { number: 7, id: '0463', mode: 'time', side: false },
        { number: 8, id: '90022', mode: 'time' },
        { number: 9, id: '2471', mode: 'reps', side: false },
        { number: 10, id: '90023', mode: 'time', side: false },
        { number: 11, id: '0274', mode: 'reps', side: false },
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
        { number: 1, id: '90024', mode: 'time' },
        { number: 2, id: '90032', mode: 'time' },
        // One repetition includes both sides followed by a double knee pull.
        { number: 3, id: '90021', mode: 'reps', side: false },
        { number: 4, id: '90025', mode: 'time' },
      ],
    },
    {
      title: 'Strengthening',
      items: [
        { number: 5, id: '90034', mode: 'reps' },
        { number: 6, id: '5998', mode: 'reps' },
        { number: 7, id: '90026', mode: 'reps' },
        { number: 8, id: '4870', mode: 'reps' },
        { number: 9, id: '90004', mode: 'reps' },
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
        { number: 1, id: '1377', mode: 'time' },
        { number: 2, id: '1059', mode: 'time' },
        { number: 3, id: '90025', mode: 'time' },
      ],
    },
    {
      title: 'Strengthening',
      items: [
        { number: 4, id: '90027', mode: 'reps', side: false },
        { number: 5, id: '90033', mode: 'reps' },
        { number: 6, id: '3712', mode: 'reps' },
        { number: 7, id: '90028', mode: 'reps' },
        { number: 8, id: '90029', mode: 'reps' },
        { number: 9, id: '90030', mode: 'reps' },
        { number: 10, id: '90034', mode: 'reps' },
        { number: 11, id: '5998', mode: 'reps' },
        { number: 12, id: '90031', mode: 'reps' },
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

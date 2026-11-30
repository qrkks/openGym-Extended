const shoulderConditioning = {
  id: 'shoulder-conditioning',
  title: 'Shoulder and rotator cuff exercises',
  url: 'https://www.orthoinfo.org/bodypart/shoulder/rotator-cuff-and-shoulder-conditioning-program/',
  guidance: 'Choose exercises with your doctor or physical therapist.',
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

// Keep the guide order and link only matching catalogue exercises.
export const REHAB_SOURCES = [
  { name: 'AAOS · OrthoInfo', programs: [shoulderConditioning, shoulderSurgery] },
]

export function rehabGuidesFor(exerciseId) {
  return REHAB_SOURCES.flatMap(({ name: sourceName, programs }) => programs
    .filter(program => program.groups.some(group => group.items.some(item => item.id === exerciseId)))
    .map(({ title, url }) => ({ title, url, sourceName })))
}

/* Brew — brew methods */

// grind: 1 (extra fine) … 6 (coarse)
// steps: dur — step length in seconds; to — target water weight (g) by the end of a pour;
// pourFor — how many seconds of the step the pour itself takes (defaults to the whole step)
window.METHODS = [
  {
    id: 'v60', kind: 'coffee', name: 'V60', full: 'Hario V60 dripper',
    blurb: 'A clean, bright cup with lively acidity. Made for light roasts.',
    dose: 15, water: 250, temp: 93, grind: 3, liquid: 'coffee',
    steps: [
      { dur: 45, type: 'pour', to: 45, pourFor: 10, title: 'Bloom', hint: 'Wet all the grounds and let them release gas.' },
      { dur: 30, type: 'pour', to: 150, title: 'First pour', hint: 'Pour in a slow spiral from the center out.' },
      { dur: 30, type: 'pour', to: 250, title: 'Second pour', hint: 'Keep the water level steady and avoid the walls.' },
      { dur: 75, type: 'wait', title: 'Drawdown', hint: 'Give the dripper a gentle swirl so the bed settles flat.' }
    ]
  },
  {
    id: 'aeropress', kind: 'coffee', name: 'AeroPress', full: 'AeroPress',
    blurb: 'A rich, sweet cup in two minutes. Very forgiving.',
    dose: 15, water: 220, temp: 85, grind: 2, liquid: 'coffee',
    steps: [
      { dur: 20, type: 'pour', to: 220, title: 'Add water', hint: 'All of it at once, evenly over the grounds.' },
      { dur: 10, type: 'action', title: 'Stir', hint: 'Three or four strokes, no more.' },
      { dur: 60, type: 'wait', title: 'Steep', hint: 'Insert the plunger slightly so nothing drips.' },
      { dur: 30, type: 'action', title: 'Press', hint: 'Press slowly and stop when you hear a hiss.' }
    ]
  },
  {
    id: 'french', kind: 'coffee', name: 'French press', full: 'French press',
    blurb: 'Full body and a soft bitterness. Perfect for two.',
    dose: 30, water: 500, temp: 94, grind: 6, liquid: 'coffee',
    steps: [
      { dur: 30, type: 'pour', to: 500, title: 'Add water', hint: 'All at once, wetting every ground.' },
      { dur: 210, type: 'wait', title: 'Steep', hint: 'Put the lid on without lowering the plunger.' },
      { dur: 60, type: 'action', title: 'Break the crust', hint: 'Stir the crust and skim the foam with a spoon.' },
      { dur: 30, type: 'action', title: 'Plunge', hint: 'Lower it just to the surface and serve right away.' }
    ]
  },
  {
    id: 'chemex', kind: 'coffee', name: 'Chemex', full: 'Chemex',
    blurb: 'An exceptionally clean, almost tea-like cup thanks to the thick filter.',
    dose: 30, water: 500, temp: 94, grind: 4, liquid: 'coffee',
    steps: [
      { dur: 45, type: 'pour', to: 60, pourFor: 12, title: 'Bloom', hint: 'Use twice as much water as coffee.' },
      { dur: 45, type: 'pour', to: 250, title: 'First pour', hint: 'Spiral pour, staying off the filter.' },
      { dur: 60, type: 'pour', to: 500, title: 'Second pour', hint: 'Slowly, keeping the water two fingers below the rim.' },
      { dur: 120, type: 'wait', title: 'Drawdown', hint: 'Wait until the coffee bed is flat and even.' }
    ]
  },
  {
    id: 'moka', kind: 'coffee', name: 'Moka pot', full: 'Stovetop moka pot',
    blurb: 'Strong, almost espresso, right on your stove.',
    dose: 18, water: 180, temp: 70, grind: 2, liquid: 'coffee',
    steps: [
      { dur: 20, type: 'pour', to: 180, title: 'Hot water in', hint: 'Up to the valve. Hot water shortens time on the heat.' },
      { dur: 20, type: 'action', title: 'Fill and assemble', hint: 'Level the coffee without tamping.' },
      { dur: 140, type: 'wait', title: 'Medium heat', hint: 'Lid open. Wait for the coffee to start rising.' },
      { dur: 30, type: 'action', title: 'Off the heat', hint: 'At the first gurgle, cool the base under cold water.' }
    ]
  },
  {
    id: 'gaiwan', kind: 'tea', name: 'Oolong', full: 'Oolong in a gaiwan',
    blurb: 'Short infusions. The flavor changes from cup to cup.',
    dose: 7, water: 110, temp: 95, grind: 0, liquid: 'oolong',
    steps: [
      { dur: 10, type: 'action', title: 'Rinse the leaves', hint: 'Pour and discard right away to wake the leaves.' },
      { dur: 20, type: 'pour', to: 110, pourFor: 5, title: 'First infusion', hint: 'A short one, then pour off all the tea.' },
      { dur: 25, type: 'pour', to: 110, pourFor: 5, title: 'Second infusion', hint: 'The leaves have opened, the taste gets fuller.' },
      { dur: 35, type: 'pour', to: 110, pourFor: 5, title: 'Third infusion', hint: 'Add 5–10 seconds to each one after this.' }
    ]
  },
  {
    id: 'sencha', kind: 'tea', name: 'Sencha', full: 'Sencha in a teapot',
    blurb: 'Fresh, grassy Japanese green tea. Keep the water cooler.',
    dose: 5, water: 200, temp: 75, grind: 0, liquid: 'sencha',
    steps: [
      { dur: 30, type: 'action', title: 'Cool the water', hint: 'Pour boiled water into cups and back to bring it to 75°.' },
      { dur: 60, type: 'pour', to: 200, pourFor: 8, title: 'Steep', hint: 'Leave the pot alone, the leaves need calm.' },
      { dur: 15, type: 'action', title: 'Pour every drop', hint: 'The last drops are the most intense.' }
    ]
  },
  {
    id: 'matcha', kind: 'tea', name: 'Matcha', full: 'Usucha matcha',
    blurb: 'Whisked powdered tea with a velvety foam.',
    dose: 2, water: 70, temp: 80, grind: 0, liquid: 'matcha',
    steps: [
      { dur: 15, type: 'action', title: 'Sift the matcha', hint: 'Through a sieve into a warm bowl so there are no lumps.' },
      { dur: 10, type: 'pour', to: 70, title: 'Add water', hint: 'Along the side of the bowl, not onto the powder.' },
      { dur: 25, type: 'action', title: 'Whisk', hint: 'Fast M-shaped strokes from the wrist.' }
    ]
  }
];

// Drink colors for journal cards
window.LIQUIDS = {
  coffee: { top: '#C9823A', a: '#7A4321', b: '#2E1A10', deep: '#3A2114' },
  oolong: { top: '#E2B862', a: '#B7832E', b: '#7A4F14', deep: '#6E4612' },
  sencha: { top: '#D6DB7A', a: '#A9B341', b: '#5F6B1C', deep: '#4F5A18' },
  matcha: { top: '#B9CF77', a: '#7E9B33', b: '#3F5418', deep: '#3D5418' }
};

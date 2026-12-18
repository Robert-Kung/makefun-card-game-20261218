// tides.js — the 6 Pier Tides. Every turn the harbour rolls three different tides onto the
// West, Central and East piers, so each pier plays differently (shown as a ribbon in its header).

export const TIDES = [
  { id: 'swell', name: 'High Swell', short: 'TIDE +1', suit: 'tide', color: '#3C9BE0', text: 'Tide cards here gain +1 power.' },
  { id: 'forge', name: 'Forge Draft', short: 'EMBER +1', suit: 'ember', color: '#E5533A', text: 'Ember cards here gain +1 power.' },
  { id: 'tailwind', name: 'Tailwind', short: 'GALE +1', suit: 'gale', color: '#2BB37E', text: 'Gale cards here gain +1 power.' },
  { id: 'hoist', name: 'Gilded Hoist', short: 'WIN +1 LANTERN', color: '#E0A526', text: 'The winner banks +1 Lantern next turn.' },
  { id: 'fog', name: 'Fog Beacon', short: 'SEAL +1', color: '#9C86E0', text: 'A sealed card here gains +1 power.' },
  { id: 'breakwater', name: 'Breakwater', short: 'DMG −1', color: '#7FA6B8', text: 'The loser here takes 1 less damage.' },
];

export const TIDE_BY_ID = Object.fromEntries(TIDES.map((t) => [t.id, t]));

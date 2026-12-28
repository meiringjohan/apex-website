'use strict';
// What is on the pages apart from the words: the page list, which edition each feature belongs to and which picture goes where.
const PAGES = ['index', 'features', 'club', 'timing', 'screens', 'phone', 'hardware', 'packages', 'faq', 'contact'];
const HOME_ADDONS = ['championship', 'endurance', 'stream-overlay'];
const CLUB_ADDONS = ['championship-plus', 'endurance-plus', 'event-manager', 'event-manager-plus', 'screen-studio', 'broadcast-studio', 'api', 'extra-track'];
const LANGS = ['en', 'es', 'it', 'fr', 'de', 'nl'];

// b = free in Home and in Club, c = Club, h:<add-on> = that Home add-on or the Club base, else the add-on itself, or several with commas
const SECTIONS = [
  { id: 'timing', shot: 'part-laps', tags: 'b b b b c b b b b b b b' },
  { id: 'blocks', shot: 'stages', tags: 'b c c b c b c c c b b c c' },
  { id: 'share', shot: 'import', tags: 'c c c c b c championship-plus,endurance-plus,event-manager,event-manager-plus,api api b' },
  { id: 'control', shot: 'race-control', tags: 'b b b b b b b c c b b c c c championship-plus,endurance-plus,event-manager,event-manager-plus' },
  { id: 'drivers', shot: 'screen-signin', tags: 'c b b b b b b c' },
  { id: 'screens', shot: 'race-screen', tags: 'b b b b c c screen-studio screen-studio screen-studio c' },
  { id: 'stream', shot: 'overlay-studio', tags: 'h:stream-overlay h:stream-overlay h:stream-overlay broadcast-studio broadcast-studio broadcast-studio broadcast-studio broadcast-studio broadcast-studio h:stream-overlay' },
  { id: 'results', shot: 'race-story', tags: 'b b b b b c c c' },
  { id: 'seasons', shot: 'event', tags: 'h:championship championship-plus c h:endurance endurance-plus event-manager event-manager-plus' },
  { id: 'cars', shot: null, tags: 'b c c b' },
  { id: 'anywhere', shot: 'hardware', tags: 'b b b b b b b b b b extra-track' },
];
const ADDON_SHOTS = {
  championship: ['championship', 'calendar', 'scoring'], endurance: ['enduro-results', 'enduro-control'], 'stream-overlay': ['overlay'],
  'championship-plus': ['championship', 'races', 'phone-scrut'], 'endurance-plus': ['enduro-control', 'enduro-results', 'phone-team'],
  'event-manager': ['event', 'phone-scrut'], 'event-manager-plus': ['event', 'stages'], 'screen-studio': ['screen-builder', 'screen-2', 'screens-list'],
  'broadcast-studio': ['overlay-studio', 'overlay-builder', 'phone-remote'], api: ['results'], 'extra-track': ['hardware', 'hw-pins'],
};
const PHONE_SHOTS = { hub: 'phone-hub', live: 'phone-live', control: 'phone-race-control', screen: 'phone-race-screen', results: 'phone-results', checkin: 'phone-signin', myraces: 'phone-myraces', calendar: 'phone-calendar', team: 'phone-team', remote: 'phone-remote', scrut: 'phone-scrut' };
// Pictures of the screens APEX ships, by APEX's own (English) name: the caption is that name in the page's language.
const LAYOUT_SHOTS = {
  'p-next': "Club race: Who's next", 'p-pace': 'Club race: Pace and charts', 'p-records': 'Club race: Records', 'p-story': 'Club race: The story so far',
  'p-heat': 'Club race: Heat result', 'p-lanes': 'Club race: Next heat on the lanes', 'p-final': 'Club race: Final result', 'p-night': 'Club race: How the night went',
  'p-practice': 'Practice A: Practice live', 'p-calendar': 'Practice: Club calendar', 'p-qual': 'Club race: Qualifying live',
  'p-break': 'Break', 'p-cup': 'Championship: Round 1 seeding and records', 'p-tower': 'Tower and clock',
  'p-enduro': 'Enduro: Race centre', 'p-pit': 'Enduro: Pit wall', 'p-elanes': 'Enduro: Lanes',
  'p-programme': 'Event: The programme',
};
const OVERLAY_SHOTS = { 'o-commentary': ['Commentary', 'pre', 9000], 'o-heats': ['Broadcast heats', 'between', 9000], 'o-pits': ['Enduro pit lower-third', 'trackcall', 9000] };
// Home's overlay looks: race type, moment, look, and which name of ships.json's looks it has
const LOOK_SHOTS = { 'l-tower': ['race', 'live', 'A', 0], 'l-strip': ['race', 'live', 'B', 1], 'l-board': ['race', 'heat', 'A', 2], 'l-heatstrip': ['race', 'heat', 'B', 3], 'l-results': ['race', 'results', 'A', 4], 'l-podium': ['race', 'results', 'B', 5], 'l-cup': ['championship', 'live', 'A', 6], 'l-team': ['endurance', 'live', 'A', 12] };
const LANE_SHOTS = { 'lane-club': 'club_race', 'lane-cup': 'championship', 'lane-enduro': 'endurance' };
// More pictures under an add-on's own ones: the screens and overlays it brings
const ADDON_GALLERY = {
  'stream-overlay': Object.keys(LOOK_SHOTS), 'broadcast-studio': Object.keys(OVERLAY_SHOTS),
  'screen-studio': ['p-next', 'p-pace', 'p-records', 'p-story', 'p-lanes', 'p-night', 'p-practice', 'p-calendar', 'p-cup', 'p-pit', 'p-elanes', ...Object.keys(LANE_SHOTS)],
};
// Clubs that don't exist, to show the branding with (tools/brands/).
const BRANDS = [{ id: 'copper-fox', name: 'Copper Fox Slot Racers', colour: '#e8772e' }, { id: 'night-heron', name: 'Night Heron Raceway', colour: '#9d8cff' }, { id: 'blue-anvil', name: 'Blue Anvil Slot Club', colour: '#2f8fe0' }];
module.exports = { BRANDS, ADDON_GALLERY, LAYOUT_SHOTS, OVERLAY_SHOTS, LOOK_SHOTS, LANE_SHOTS, PAGES, HOME_ADDONS, CLUB_ADDONS, LANGS, SECTIONS, ADDON_SHOTS, PHONE_SHOTS };

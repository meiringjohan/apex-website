'use strict';
// What is on the pages apart from the words: the page list, which edition each feature belongs to and which picture goes where.
const PAGES = ['index', 'features', 'timing', 'screens', 'phone', 'hardware', 'pricing', 'faq', 'contact'];
const HOME_ADDONS = ['championship', 'endurance', 'stream-overlay'];
const CLUB_ADDONS = ['championship-plus', 'endurance-plus', 'event-manager', 'event-manager-plus', 'screen-studio', 'broadcast-studio', 'api', 'extra-track'];
const LANGS = ['en', 'es', 'it', 'fr', 'de', 'nl'];

// b = free in Home and in Club, c = Club, h:<add-on> = that Home add-on or the Club base, most / plus = several Club add-ons, else the add-on itself
const SECTIONS = [
  { id: 'timing', shot: 'part-laps', tags: 'b b b b c b b b b b b b' },
  { id: 'blocks', shot: 'stages', tags: 'b c c b c b c c c b b c c' },
  { id: 'share', shot: 'import', tags: 'c c c c b c most api b' },
  { id: 'control', shot: 'race-control', tags: 'b b b b b b b c c b b c c c plus' },
  { id: 'drivers', shot: 'screen-signin', tags: 'c b b b b b b c' },
  { id: 'screens', shot: 'race-screen', tags: 'b b b b c c screen-studio screen-studio screen-studio c' },
  { id: 'stream', shot: 'overlay-studio', tags: 'h:stream-overlay h:stream-overlay h:stream-overlay broadcast-studio broadcast-studio broadcast-studio broadcast-studio broadcast-studio broadcast-studio h:stream-overlay' },
  { id: 'results', shot: 'race-story', tags: 'b b b b b c c c' },
  { id: 'seasons', shot: 'event', tags: 'h:championship championship-plus c h:endurance endurance-plus event-manager event-manager-plus' },
  { id: 'cars', shot: null, tags: 'b c c b' },
  { id: 'anywhere', shot: 'hardware', tags: 'b b b b b b b b b b' },
];
const ADDON_SHOTS = {
  championship: ['championship'], endurance: ['enduro-results'], 'stream-overlay': ['overlay'],
  'championship-plus': ['championship', 'phone-scrut'], 'endurance-plus': ['enduro-results', 'phone-team'],
  'event-manager': ['event'], 'event-manager-plus': ['event'], 'screen-studio': ['screen-builder', 'screen-2', 'lane-screen'],
  'broadcast-studio': ['overlay-studio', 'overlay-builder', 'phone-remote'], api: ['results'], 'extra-track': ['hardware'],
};
const PHONE_SHOTS = { hub: 'phone-hub', live: 'phone-live', control: 'phone-race-control', screen: 'phone-race-screen', results: 'phone-results', checkin: 'phone-signin', team: 'phone-team', remote: 'phone-remote', scrut: 'phone-scrut' };
// price key per add-on; the bundles and what they hold (as in pricing-data.json)
const BUNDLES = [['Race Club', 'bundle_race_club', ['championship-plus', 'endurance-plus', 'event-manager']], ['Broadcast', 'bundle_broadcast', ['broadcast-studio', 'screen-studio']], ['Complete', 'bundle_complete', ['championship-plus', 'endurance-plus', 'event-manager-plus', 'broadcast-studio', 'screen-studio', 'api']]];
const priceKey = (a) => (HOME_ADDONS.includes(a) ? 'home_' : '') + a.replace(/-/g, '_');
module.exports = { PAGES, HOME_ADDONS, CLUB_ADDONS, LANGS, SECTIONS, ADDON_SHOTS, PHONE_SHOTS, BUNDLES, priceKey };

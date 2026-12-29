// The files of the game, in the order in which the page runs them.
// They are joined into one script, so a file can use every name declared in the files above it, and functions of all files.
export const MODULES = [
  // Rules: no display. These are real modules, which the tools and the tests also use.
  'rules/armies.js',
  'rules/engine.js',
  'rules/ai.js',
  'rules/lessons.js',
  'rules/map.js',
  'rules/world.js',
  // Drawing and sound
  'ui/icons.js',
  'ui/art.js',
  'ui/atlas.js',
  'ui/figures.js',
  'ui/scene.js',
  'ui/audio.js',
  'ui/fx.js',
  // Battle screen
  'ui/shared.js',
  'ui/board.js',
  'ui/panels.js',
  'ui/forecast.js',
  'ui/playback.js',
  'ui/staging.js',
  'ui/controls.js',
  // Windows
  'ui/settings.js',
  'ui/home.js',
  'ui/battle.js',
  'ui/guide.js',
  // Campaign screen
  'ui/campaign.js',
  'ui/campaign-map.js',
  'ui/campaign-panel.js',
  'ui/campaign-pointer.js',
  'ui/campaign-dialogs.js',
  'ui/campaign-orders.js',
  'ui/campaign-start.js',
  // Opens the home page
  'ui/main.js',
];

// Imports and exports have no use once the files are joined.
export const strip = code => code.replace(/^import [\s\S]*?;\n/gm, '').replace(/^export /gm, '');

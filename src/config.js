// ─── Central config — tweak positions, sizes, timing here ───
const CFG = {

  // ─── Canvas (must match <canvas> attributes) ───
  W: 1600,
  H: 900,

  // ─── Acorn appearance & positioning ───
  acornSize: 210,           // image height/width in px
  acornFont: 'bold 78px "Varela Round", sans-serif',
  acornGlowR: 129,          // glow circle radius
  acornLetterY: 44,          // letter Y offset within acorn (+ = lower)

  // ─── Squirrel sizes ───
  sqSize: 312,              // normal image size
  sqFlySize: 468,           // flying image size (1.5×)

  // ─── Squirrel positions ───
  sqHeadY: -100,            // bonk target Y (relative to squirrel center)
  sqFlyStartY: 1268,         // flying arc start Y
  sqFlyArc: 180,            // flying arc height (px)
  sqLerp: 0.08,             // position smoothing per frame
  sqTilt: -0.15,            // flying rotation (radians)
  sqSx: 0.9,                // flying horizontal squash
  sqSy: 0.8,                // flying vertical squash

  // ─── Animation timing (frames) ───
  hopDur: 18,               // frames per hop (300 ms at 60fps)
  eatDur: 30,               // frames the eat image shows (~1s at 60fps)
  bonkDur: 60,              // frames the dazed image shows (~1s at 60fps)
  encourageDur: 60,         // frames encouragement poses show (~1s at 60fps)
  idleThreshold: 300,       // frames of idle before squirrel gets annoyed (~5s at 60fps)
  annoyedSwitchInterval: 30, // frames between switching leg-up / leg-down poses
  lvlDelay: 50,
  flyDur: 65,              // flying entry duration in frames
  levelOverride: 0,          // 0 = normal, 1-4 = start at that level (debug)
  soundOn: true,             // false = start muted; true = start with music+sfx (mode 2)

};

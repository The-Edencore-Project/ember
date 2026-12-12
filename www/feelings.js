// Ember's feeling engine — the core.
// Three interoceptive variables that decay, react, and persist.
// Nothing else. No mood network yet. Keep it honest.

const STORAGE_KEY = "ember.soul.v1";

const Ember = {
  state: {
    energy: 0.7,   // 0..1 — depletes with time, refills on feed
    warmth: 0.6,   // 0..1 — drifts toward neutral, boosted by care
    mood:   0.5,   // 0..1 — 0 = withdrawn, 1 = open
    lastSeen: Date.now(),
    visits: 0,
  },

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        Object.assign(this.state, saved);
        this.state.visits += 1;
      }
    } catch (e) { /* fresh start */ }
  },

  save() {
    this.state.lastSeen = Date.now();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch (e) {}
  },

  // Called every tick with elapsed seconds.
  tick(dt) {
    const s = this.state;

    // energy decays slowly
    s.energy = clamp(s.energy - dt * 0.002, 0, 1);

    // warmth drifts toward 0.5 (neutral)
    s.warmth += (0.5 - s.warmth) * dt * 0.02;

    // mood follows a soft blend of energy + warmth
    const target = (s.energy * 0.4 + s.warmth * 0.6);
    s.mood += (target - s.mood) * dt * 0.03;

    // clamp
    s.energy = clamp(s.energy, 0, 1);
    s.warmth = clamp(s.warmth, 0, 1);
    s.mood   = clamp(s.mood,   0, 1);
  },

  // Actions
  feed()  { this.state.energy = clamp(this.state.energy + 0.25, 0, 1); this.save(); },
  warm()  { this.state.warmth = clamp(this.state.warmth + 0.2,  0, 1); this.save(); },
  rest()  { this.state.energy = clamp(this.state.energy + 0.1,  0, 1);
            this.state.warmth = clamp(this.state.warmth + 0.05, 0, 1); this.save(); },

  // How long since last visit (seconds)
  absence() {
    return (Date.now() - this.state.lastSeen) / 1000;
  },
};

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
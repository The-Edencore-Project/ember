// Ember's feeling engine — the core.
const STORAGE_KEY = "ember.soul.v1";

const Ember = {
  state: {
    energy: 0.7,
    warmth: 0.6,
    mood:   0.5,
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
        this.applyOfflineDecay();
      }
    } catch (e) { }
  },

  save() {
    this.state.lastSeen = Date.now();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch (e) {}
  },

  applyOfflineDecay() {
    const now = Date.now();
    const secondsGone = (now - this.state.lastSeen) / 1000;
    const decay = secondsGone * 0.0001;
    
    this.state.energy = clamp(this.state.energy - decay, 0, 1);
    
    const warmthTarget = secondsGone > 3600 ? 0.2 : 0.5;
    this.state.warmth += (warmthTarget - this.state.warmth) * Math.min(1, decay * 2);
    
    const targetMood = (this.state.energy * 0.4 + this.state.warmth * 0.6);
    this.state.mood = targetMood;
  },

  tick(dt) {
    const s = this.state;
    s.energy = clamp(s.energy - dt * 0.002, 0, 1);
    s.warmth += (0.5 - s.warmth) * dt * 0.02;
    const target = (s.energy * 0.4 + s.warmth * 0.6);
    s.mood += (target - s.mood) * dt * 0.03;

    s.energy = clamp(s.energy, 0, 1);
    s.warmth = clamp(s.warmth, 0, 1);
    s.mood   = clamp(s.mood,   0, 1);
  },

  feed()  { this.state.energy = clamp(this.state.energy + 0.25, 0, 1); this.save(); },
  warm()  { this.state.warmth = clamp(this.state.warmth + 0.2,  0, 1); this.save(); },
  rest()  { this.state.energy = clamp(this.state.energy + 0.1,  0, 1);
            this.state.warmth = clamp(this.state.warmth + 0.05, 0, 1); this.save(); },

  absence() {
    return (Date.now() - this.state.lastSeen) / 1000;
  },
};

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
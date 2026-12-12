const STORAGE_KEY = "ember.soul.v2";

const Ember = {
  state: {
    energy: 0.7,
    warmth: 0.6,
    mood: "neutral", 
    moodTimer: 0,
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
    const secondsGone = (Date.now() - this.state.lastSeen) / 1000;
    const decay = secondsGone * 0.0001;
    
    this.state.energy = clamp(this.state.energy - decay, 0, 1);
    
    if (secondsGone > 3600) {
      this.state.mood = "sad";
      this.state.warmth = 0.2;
    }
  },

  tick(dt) {
    const s = this.state;

    // Passive decay (only if not at 0)
    if (s.energy > 0) {
      s.energy = clamp(s.energy - dt * 0.002, 0, 1);
    }
    
    s.warmth += (0.5 - s.warmth) * dt * 0.02;

    if (s.moodTimer > 0) {
      s.moodTimer -= dt;
    } else {
      if (s.energy < 0.2) {
        s.mood = "sad";
      } else if (s.warmth > 0.8) {
        s.mood = "playful";
      } else {
        s.mood = "neutral";
      }
    }
  },

  feed() {
    this.state.energy = clamp(this.state.energy + 0.25, 0, 1);
    this.state.warmth = clamp(this.state.warmth + 0.1, 0, 1);
    if (this.state.mood === "sad" && this.state.energy > 0.5) {
      this.state.mood = "neutral";
    }
    this.save();
  },

  warm() {
    this.state.warmth = clamp(this.state.warmth + 0.2, 0, 1);
    if (this.state.mood === "playful") {
      this.state.moodTimer = 10.0;
    }
    this.save();
  },

  rest() {
    this.state.energy = clamp(this.state.energy + 0.1, 0, 1);
    this.state.warmth = clamp(this.state.warmth + 0.05, 0, 1);
    this.save();
  },

  absence() {
    return (Date.now() - this.state.lastSeen) / 1000;
  },
};

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
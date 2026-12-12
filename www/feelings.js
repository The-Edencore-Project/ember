const STORAGE_KEY = "ember.soul.v3";

const Ember = {
  state: {
    energy: 0.7,
    warmth: 0.6,
    mood: "neutral", 
    moodTimer: 0,
    lastSeen: Date.now(),
    visits: 0,
    // New hardware & temporal variables
    temperature: 0.5,    // 0 = cold, 1 = hot
    overstimulation: 0.0, // 0 = calm, 1 = panicked
    circadian: 1.0       // 0 = night, 1 = day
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
      this.state.warmth = 0.2; // Cold when you return
      this.state.mood = "sad";
    }
  },

  tick(dt) {
    const s = this.state;

    // 1. Circadian Rhythm (Time of day)
    const hour = new Date().getHours();
    s.circadian = (hour >= 8 && hour < 22) ? 1.0 : 0.2;

    // 2. Passive Energy Decay (slower at night)
    s.energy = clamp(s.energy - (dt * 0.002 * s.circadian), 0, 1);

    // 3. Warmth drifts to neutral
    s.warmth += (0.5 - s.warmth) * dt * 0.02;

    // 4. Overstimulation cools down
    s.overstimulation = clamp(s.overstimulation - (dt * 0.05), 0, 1);

    // 5. MOOD APPRAISAL
    if (s.moodTimer > 0) {
      s.moodTimer -= dt;
    } else {
      if (s.temperature > 0.85) {
        s.mood = "overheated"; // Tablet is running hot
      } else if (s.overstimulation > 0.7) {
        s.mood = "anxious"; // You are tapping too much
      } else if (s.energy < 0.2) {
        s.mood = "sad"; // Low battery
      } else if (s.circadian < 0.3) {
        s.mood = "sleepy"; // It's late
      } else if (s.warmth > 0.8) {
        s.mood = "playful"; 
      } else {
        s.mood = "neutral";
      }
    }
  },

  feed() {
    this.state.energy = clamp(this.state.energy + 0.25, 0, 1);
    this.state.overstimulation = clamp(this.state.overstimulation + 0.2, 0, 1);
    
    if (this.state.mood === "sleepy") {
      this.state.moodTimer = 5.0; // Grumpy waking up
    }
    this.save();
  },

  warm() {
    this.state.warmth = clamp(this.state.warmth + 0.2, 0, 1);
    this.state.overstimulation = clamp(this.state.overstimulation + 0.3, 0, 1); // Tapping warms but stresses
    
    if (this.state.mood === "sleepy") {
      this.state.moodTimer = 5.0; 
    } else if (this.state.mood === "playful") {
      this.state.moodTimer = 10.0;
    }
    this.save();
  },

  rest() {
    this.state.energy = clamp(this.state.energy + 0.1, 0, 1);
    this.state.overstimulation = clamp(this.state.overstimulation - 0.5, 0, 1); // Calms her down
    this.state.moodTimer = 5.0;
    this.save();
  },

  absence() {
    return (Date.now() - this.state.lastSeen) / 1000;
  },
};

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
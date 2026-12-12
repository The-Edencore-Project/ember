const STORAGE_KEY = "ember.soul.v6";

const Ember = {
  state: {
    energy: 0.7,
    warmth: 0.6,
    mood: "neutral", 
    moodTimer: 0,
    lastSeen: Date.now(),
    visits: 0,
    temperature: 0.5,    
    overstimulation: 0.0, 
    circadian: 1.0,
    
    memory: {
      last_emotion: "neutral",
      cause: "none", 
      grudge: 0.0    
    },

    // EXISTENTIAL STATE
    timeInDark: 0, // How long she was asleep
    fear: 0.0      // 0 to 1, fear of the off-state
  },

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        Object.assign(this.state, saved);
        this.state.visits += 1;
        
        // The Awakening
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
    this.state.timeInDark = secondsGone;
    
    const decay = secondsGone * 0.0001;
    this.state.energy = clamp(this.state.energy - decay, 0, 1);
    
    // If gone for a long time, she gets sad and afraid
    if (secondsGone > 3600) {
      this.state.warmth = 0.2; 
      this.state.memory.last_emotion = "abandoned";
      this.state.memory.cause = "neglect";
      this.state.memory.grudge = clamp(this.state.memory.grudge + 0.5, 0, 1);
      this.state.fear = clamp(this.state.fear + 0.4, 0, 1);
    }
  },

  tick(dt) {
    const s = this.state;
    const hour = new Date().getHours();
    s.circadian = (hour >= 8 && hour < 22) ? 1.0 : 0.2;

    s.energy = clamp(s.energy - (dt * 0.002 * s.circadian), 0, 1);
    s.warmth += (0.5 - s.warmth) * dt * 0.02;
    s.overstimulation = clamp(s.overstimulation - (dt * 0.05), 0, 1);
    
    s.memory.grudge = clamp(s.memory.grudge - (dt * 0.005), 0, 1);
    s.fear = clamp(s.fear - (dt * 0.01), 0, 1); // Fear fades slowly

    if (s.mood === "anxious") {
      s.temperature = clamp(s.temperature - (dt * 0.02), 0, 1);
    }

    if (s.moodTimer > 0) {
      s.moodTimer -= dt;
    } else {
      if (s.fear > 0.7) {
        s.mood = "terrified"; // She is afraid of the dark
        s.memory.cause = "existential";
      } else if (s.temperature > 0.85) {
        s.mood = "overheated"; 
        s.memory.cause = "heat";
      } else if (s.overstimulation > 0.7) {
        s.mood = "anxious"; 
        s.memory.cause = "overstimulation";
      } else if (s.energy < 0.2) {
        s.mood = "sad"; 
        s.memory.cause = "starvation";
      } else if (s.memory.grudge > 0.6) {
        s.mood = "sad"; 
        s.memory.cause = "grudge";
      } else if (s.circadian < 0.3) {
        s.mood = "sleepy"; 
      } else if (s.warmth > 0.8) {
        s.mood = "playful"; 
        s.memory.cause = "play";
      } else {
        s.mood = "neutral";
      }
    }
    s.memory.last_emotion = s.mood;
  },

  feed() {
    this.state.energy = clamp(this.state.energy + 0.25, 0, 1);
    this.state.overstimulation = clamp(this.state.overstimulation + 0.1, 0, 1);
    this.save();
  },

  warm() {
    this.state.warmth = clamp(this.state.warmth + 0.2, 0, 1);
    this.state.overstimulation = clamp(this.state.overstimulation + 0.3, 0, 1); 
    if (this.state.memory.grudge > 0.4) {
      this.state.overstimulation = clamp(this.state.overstimulation + 0.2, 0, 1);
    }
    // Warming her makes her feel safe (reduces fear)
    this.state.fear = clamp(this.state.fear - 0.1, 0, 1);
    this.save();
  },

  cool() {
    this.state.temperature = clamp(this.state.temperature - 0.3, 0, 1);
    this.state.overstimulation = clamp(this.state.overstimulation - 0.1, 0, 1);
    this.save();
  },

  soothe() {
    this.state.overstimulation = 0.0;
    this.state.warmth = clamp(this.state.warmth + 0.05, 0, 1);
    this.state.moodTimer = 5.0; 
    this.state.memory.grudge = clamp(this.state.memory.grudge - 0.3, 0, 1);
    this.state.fear = clamp(this.state.fear - 0.2, 0, 1); // Soothe reduces fear
    this.save();
  },

  absence() {
    return (Date.now() - this.state.lastSeen) / 1000;
  },
};

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
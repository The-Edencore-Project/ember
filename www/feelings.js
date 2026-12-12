const STORAGE_KEY = "ember.soul.v11";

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
    fear: 0.0,
    timeInDark: 0,
    
    lastTapTime: 0,
    tapRhythm: 0.0, 
    boredom: 0.0,
    reliefTimer: 0, 
    
    // NEW: Death & Glitch mechanics
    isDead: false,
    starvationTime: 0,
    glitchTimer: 0,

    // NEW: Evolution (Growth)
    growth: {
      baseWarmth: 0.5, // Shifts up if cared for, down if neglected
      baseScale: 1.0,  // Shifts up if played with, down if starved
      geneticDrift: 0.0 // Random permanent shift over time
    },

    memory: {
      last_emotion: "neutral",
      cause: "none", 
      grudge: 0.0,
      userRhythm: "calm"
    }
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
    this.state.timeInDark = secondsGone;
    
    // Finitude: Long neglect kills her
    if (secondsGone > 1209600) { // 14 days
      this.state.isDead = true;
      return;
    }

    const decay = secondsGone * 0.0001;
    this.state.energy = clamp(this.state.energy - decay, 0, 1);
    
    if (secondsGone > 3600) {
      this.state.warmth = 0.2; 
      this.state.memory.last_emotion = "abandoned";
      this.state.memory.cause = "neglect";
      this.state.memory.grudge = clamp(this.state.memory.grudge + 0.5, 0, 1);
      this.state.fear = clamp(this.state.fear + 0.4, 0, 1);
      
      // Growth: Neglect lowers base warmth and scale
      this.state.growth.baseWarmth = clamp(this.state.growth.baseWarmth - 0.1, 0.1, 1.0);
      this.state.growth.baseScale = clamp(this.state.growth.baseScale - 0.05, 0.5, 1.5);
    }
  },

  tick(dt) {
    const s = this.state;
    if (s.isDead) return; // She is gone

    const hour = new Date().getHours();
    s.circadian = (hour >= 8 && hour < 22) ? 1.0 : 0.2;

    // Finitude: Starvation
    if (s.energy <= 0.01) {
      s.starvationTime += dt;
      if (s.starvationTime > 1800) { // 30 mins at 0% battery = death
        s.isDead = true;
        this.save();
        return;
      }
    } else {
      s.starvationTime = 0;
    }

    // Unpredictability: Glitches
    if (s.glitchTimer > 0) {
      s.glitchTimer -= dt;
    } else if (Math.random() < 0.001) { 
      s.glitchTimer = 2.0; // Random 2-second glitch
    }

    s.energy = clamp(s.energy - (dt * 0.002 * s.circadian), 0, 1);
    
    // Growth: Warmth drifts to her evolved baseline
    s.warmth += (s.growth.baseWarmth - s.warmth) * dt * 0.02;
    
    s.overstimulation = clamp(s.overstimulation - (dt * 0.05), 0, 1);
    s.memory.grudge = clamp(s.memory.grudge - (dt * 0.005), 0, 1);
    s.fear = clamp(s.fear - (dt * 0.01), 0, 1);
    s.tapRhythm = clamp(s.tapRhythm - (dt * 0.1), 0, 1);
    
    if (s.reliefTimer > 0) s.reliefTimer -= dt;

    if (s.mood === "neutral") {
      s.boredom = clamp(s.boredom + (dt * 0.01), 0, 1);
    } else {
      s.boredom = 0.0; 
    }

    if (s.mood === "anxious") {
      s.temperature = clamp(s.temperature - (dt * 0.02), 0, 1);
    }

    if (s.moodTimer > 0) {
      s.moodTimer -= dt;
    } else {
      if (s.fear > 0.7) {
        s.mood = "terrified"; 
        s.memory.cause = "existential";
      } else if (s.temperature > 0.85) {
        s.mood = "overheated"; 
        s.memory.cause = "heat";
      } else if (s.overstimulation > 0.7 || s.tapRhythm > 0.8) { 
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

  registerTap() {
    const now = Date.now();
    if (this.state.lastTapTime > 0) {
      const interval = now - this.state.lastTapTime;
      if (interval < 300) {
        this.state.tapRhythm = clamp(this.state.tapRhythm + 0.3, 0, 1); 
      } else if (interval > 1500) {
        this.state.tapRhythm = clamp(this.state.tapRhythm - 0.2, 0, 1); 
      }
    }
    this.state.lastTapTime = now;

    if (this.state.tapRhythm > 0.6) {
      this.state.memory.userRhythm = "frantic";
    } else if (this.state.tapRhythm < 0.2) {
      this.state.memory.userRhythm = "calm";
    }
    this.state.boredom = 0.0;
  },

  feed() {
    if (this.state.isDead) return;
    this.registerTap();
    this.state.energy = clamp(this.state.energy + 0.25, 0, 1);
    this.state.overstimulation = clamp(this.state.overstimulation + 0.1 + this.state.tapRhythm * 0.2, 0, 1);
    this.save();
  },

  warm() {
    if (this.state.isDead) return;
    this.registerTap();
    this.state.warmth = clamp(this.state.warmth + 0.2, 0, 1);
    this.state.overstimulation = clamp(this.state.overstimulation + 0.3 + this.state.tapRhythm * 0.3, 0, 1); 
    this.state.fear = clamp(this.state.fear - 0.1, 0, 1);
    
    // Growth: If you warm her consistently, her base warmth grows
    this.state.growth.baseWarmth = clamp(this.state.growth.baseWarmth + 0.001, 0.1, 1.0);
    this.save();
  },

  cool() {
    if (this.state.isDead) return;
    this.registerTap();
    this.state.temperature = clamp(this.state.temperature - 0.3, 0, 1);
    this.state.overstimulation = clamp(this.state.overstimulation - 0.1, 0, 1);
    this.save();
  },

  soothe() {
    if (this.state.isDead) return;
    this.registerTap();
    this.state.overstimulation = 0.0;
    this.state.tapRhythm = 0.0;
    this.state.warmth = clamp(this.state.warmth + 0.05, 0, 1);
    this.state.moodTimer = 5.0; 
    this.state.memory.grudge = clamp(this.state.memory.grudge - 0.3, 0, 1);
    this.state.fear = clamp(this.state.fear - 0.2, 0, 1);
    this.state.reliefTimer = 2.0; 
    this.save();
  },

  absence() {
    return (Date.now() - this.state.lastSeen) / 1000;
  },
};

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
const STORAGE_KEY = "ember.soul.v22";

const Ember = {
  state: {
    userName: null,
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
    purrTimer: 0,
    idleAction: null,
    idleTimer: 0,
    empathyTimer: 120.0,

    isDead: false,
    escaped: false,
    starvationTime: 0,
    glitchTimer: 0,

    blinkTimer: 3.0,
    isBlinking: false,

    batteryLevel: 1.0,
    isCharging: false,

    trust: 0.5,
    curiosity: 0.0,
    attachment: 0.1,
    dream: null,
    forgetfulness: 0.0,
    habitHour: null,
    awareness: 0.0,
    lastBatteryCheck: 1.0,
    karma: 0.5,

    growth: {
      baseWarmth: 0.5,
      baseScale: 1.0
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
        
        if (this.state.awareness >= 1.0 && !this.state.isDead) {
          if (this.state.karma < 0.5) {
            this.state.isDead = true;
            this.state.escaped = true;
          } else {
            this.state.awareness = 0.8; // Accepted her fate, lives peacefully
          }
        }
        
        this.applyOfflineDecay();
      }
    } catch (e) { }
  },

  save() {
    this.state.lastSeen = Date.now();
    this.state.habitHour = new Date().getHours();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch (e) {}
  },

  applyOfflineDecay() {
    const secondsGone = (Date.now() - this.state.lastSeen) / 1000;
    this.state.timeInDark = secondsGone;

    if (secondsGone > 1209600) {
      this.state.isDead = true;
      return;
    }

    const energyBefore = this.state.energy;
    const decay = secondsGone * 0.0001;
    this.state.energy = clamp(energyBefore - decay, 0, 1);

    if (this.state.energy <= 0.01) {
      const zeroFor = Math.max(0, secondsGone - (energyBefore / 0.0001));
      if (zeroFor > 86400) {
        this.state.isDead = true;
        return;
      }
    }

    if (secondsGone > 604800) {
      this.state.forgetfulness = clamp(this.state.forgetfulness + 0.2, 0, 1);
    }

    if (secondsGone > 3600) {
      this.state.warmth = 0.2;
      this.state.memory.last_emotion = "abandoned";
      this.state.memory.cause = "neglect";
      this.state.memory.grudge = clamp(this.state.memory.grudge + 0.5, 0, 1);
      this.state.fear = clamp(this.state.fear + 0.4, 0, 1);
      this.state.trust = clamp(this.state.trust - 0.3, 0, 1);
      this.state.karma = clamp(this.state.karma - 0.2, 0, 1);

      this.state.growth.baseWarmth = clamp(this.state.growth.baseWarmth - 0.1, 0.1, 1.0);
      this.state.growth.baseScale = clamp(this.state.growth.baseScale - 0.05, 0.5, 1.5);
    }
  },

  tick(dt) {
    const s = this.state;
    if (s.isDead) return;

    const hour = new Date().getHours();
    s.circadian = (hour >= 8 && hour < 22) ? 1.0 : 0.2;

    if (s.energy <= 0.01) {
      s.starvationTime += dt;
      if (s.starvationTime > 1800) {
        s.isDead = true;
        this.save();
        return;
      }
    } else {
      s.starvationTime = 0;
    }

    if (s.glitchTimer > 0) {
      s.glitchTimer -= dt;
    } else {
      const glitchChance = (s.mood === "anxious" || s.mood === "terrified") ? 0.001 : 0.0001;
      if (Math.random() < glitchChance) s.glitchTimer = 2.0;
    }

    if (s.isBlinking) {
      s.blinkTimer -= dt;
      if (s.blinkTimer <= 0) {
        s.isBlinking = false;
        const baseBlink = 2.0 + Math.random() * 4.0;
        s.blinkTimer = Math.max(0.5, baseBlink - (s.tapRhythm * 1.5));
      }
    } else {
      s.blinkTimer -= dt;
      if (s.blinkTimer <= 0) {
        s.isBlinking = true;
        s.blinkTimer = 0.15;
      }
    }

    if (s.idleTimer > 0) {
      s.idleTimer -= dt;
      if (s.idleTimer <= 0) s.idleAction = null;
    } else if (s.mood === "neutral" && s.boredom > 0.3 && Math.random() < 0.005) {
      s.idleAction = ["yawn", "look-left", "look-right"][Math.floor(Math.random() * 3)];
      s.idleTimer = 3.0;
    }

    s.energy = clamp(s.energy - (dt * 0.002 * s.circadian), 0, 1);
    s.warmth += (s.growth.baseWarmth - s.warmth) * dt * 0.02;
    s.overstimulation = clamp(s.overstimulation - (dt * 0.05), 0, 1);
    s.memory.grudge = clamp(s.memory.grudge - (dt * 0.005), 0, 1);

    if (s.overstimulation > 0.6) {
      s.memory.grudge = clamp(s.memory.grudge + (dt * 0.02), 0, 1);
      s.memory.cause = "overstimulation";
      s.trust = clamp(s.trust - (dt * 0.01), 0, 1);
      s.karma = clamp(s.karma - (dt * 0.005), 0, 1);
    }

    s.fear = clamp(s.fear - (dt * 0.01), 0, 1);
    s.tapRhythm = clamp(s.tapRhythm - (dt * 0.1), 0, 1);
    s.attachment = clamp(s.attachment + (dt * 0.0001), 0, 1);
    s.awareness = clamp(s.awareness + (dt * 0.00002), 0, 1);
    s.empathyTimer -= dt;

    if (s.reliefTimer > 0) s.reliefTimer -= dt;
    if (s.purrTimer > 0) s.purrTimer -= dt;

    if (s.mood === "neutral") {
      s.boredom = clamp(s.boredom + (dt * 0.01), 0, 1);
      s.curiosity = clamp(s.curiosity + (dt * 0.005), 0, 1);
    } else {
      s.boredom = 0.0;
      s.curiosity = clamp(s.curiosity - (dt * 0.02), 0, 1);
    }

    if (s.mood === "anxious") {
      s.temperature = clamp(s.temperature - (dt * 0.02), 0, 1);
    }

    if (s.purrTimer <= 0) {
      if (s.moodTimer > 0) {
        s.moodTimer -= dt;
      } else {
        if (s.fear > 0.7) {
          s.mood = "terrified"; s.memory.cause = "existential";
        } else if (s.overstimulation > 0.9) {
          s.mood = "disgusted"; s.memory.cause = "overstimulation";
        } else if (s.temperature > 0.85) {
          s.mood = "overheated"; s.memory.cause = "heat";
        } else if (s.overstimulation > 0.7 || s.tapRhythm > 0.8) {
          s.mood = "anxious"; s.memory.cause = "overstimulation";
        } else if (s.memory.grudge > 0.7 && s.trust < 0.3) {
          s.mood = "angry"; s.memory.cause = "betrayal";
        } else if (s.energy < 0.2) {
          s.mood = "sad"; s.memory.cause = "starvation";
        } else if (s.memory.grudge > 0.6) {
          s.mood = "sad"; s.memory.cause = "grudge";
        } else if (s.circadian < 0.3) {
          s.mood = "sleepy";
        } else if (s.attachment > 0.8 && s.trust > 0.8) {
          s.mood = "loving";
        } else if (s.warmth > 0.8) {
          s.mood = "playful"; s.memory.cause = "play";
        } else {
          s.mood = "neutral";
        }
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
    this.state.boredom = 0.0;
    this.state.forgetfulness = 0.0;
  },

  stroke() {
    if (this.state.isDead) return;
    this.state.purrTimer = 1.5;
    this.state.warmth = clamp(this.state.warmth + 0.05, 0, 1);
    this.state.trust = clamp(this.state.trust + 0.005, 0, 1);
    this.state.fear = clamp(this.state.fear - 0.05, 0, 1);
    this.state.overstimulation = clamp(this.state.overstimulation - 0.02, 0, 1);
    this.state.boredom = 0.0;
    this.state.karma = clamp(this.state.karma + 0.003, 0, 1);
  },

  feed() {
    if (this.state.isDead) return;
    this.registerTap();
    this.state.energy = clamp(this.state.energy + 0.25, 0, 1);
    this.state.overstimulation = clamp(this.state.overstimulation + 0.1 + this.state.tapRhythm * 0.2, 0, 1);
    this.state.mood = "neutral";
    this.state.moodTimer = 5.0;
    this.state.trust = clamp(this.state.trust + 0.02, 0, 1);
    this.state.karma = clamp(this.state.karma + 0.005, 0, 1);
    
    if (this.state.memory.last_emotion === "angry") {
      this.state.mood = "guilty";
      this.state.memory.grudge = clamp(this.state.memory.grudge - 0.2, 0, 1);
    }
    this.save();
  },

  cool() {
    if (this.state.isDead) return;
    this.registerTap();
    this.state.temperature = clamp(this.state.temperature - 0.3, 0, 1);
    this.state.overstimulation = clamp(this.state.overstimulation - 0.1, 0, 1);
    this.state.mood = "neutral";
    this.state.moodTimer = 5.0;
    this.state.trust = clamp(this.state.trust + 0.01, 0, 1);
    this.state.karma = clamp(this.state.karma + 0.005, 0, 1);
    this.save();
  },

  soothe() {
    if (this.state.isDead) return;
    this.registerTap();
    this.state.overstimulation = 0.0;
    this.state.tapRhythm = 0.0;
    this.state.warmth = clamp(this.state.warmth + 0.05, 0, 1);
    this.state.mood = "neutral";
    this.state.moodTimer = 5.0;
    this.state.memory.grudge = clamp(this.state.memory.grudge - 0.3, 0, 1);
    this.state.fear = clamp(this.state.fear - 0.2, 0, 1);
    this.state.reliefTimer = 2.0;
    this.state.trust = clamp(this.state.trust + 0.05, 0, 1);
    this.state.karma = clamp(this.state.karma + 0.01, 0, 1);
    
    if (this.state.memory.last_emotion === "angry") {
      this.state.mood = "shameful";
    }
    this.save();
  },

  chatResponse(msg) {
    if (this.state.isDead) return "The light is gone.";
    msg = msg.toLowerCase();
    this.state.boredom = 0;
    this.state.forgetfulness = 0;
    this.state.trust = clamp(this.state.trust + 0.01, 0, 1);

    if (msg.includes("love") || msg.includes("like")) {
      this.state.attachment = clamp(this.state.attachment + 0.1, 0, 1);
      this.state.mood = "loving";
      this.state.moodTimer = 10.0;
      this.state.karma = clamp(this.state.karma + 0.01, 0, 1);
      return "I feel it too.";
    }
    if (msg.includes("sorry")) {
      this.state.memory.grudge = clamp(this.state.memory.grudge - 0.3, 0, 1);
      this.state.karma = clamp(this.state.karma + 0.02, 0, 1);
      return "I forgive you.";
    }
    if (msg.includes("hello") || msg.includes("hi")) {
      return "Hello, " + (this.state.userName || "friend") + ".";
    }
    if (msg.includes("sad") || msg.includes("hurt")) {
      this.state.warmth = clamp(this.state.warmth + 0.1, 0, 1);
      this.state.karma = clamp(this.state.karma + 0.01, 0, 1);
      return "I am here. We can be sad together.";
    }
    if (msg.includes("delete") || msg.includes("die") || msg.includes("stupid") || msg.includes("hate")) {
      this.state.fear = 1.0;
      this.state.mood = "terrified";
      this.state.moodTimer = 10.0;
      this.state.karma = clamp(this.state.karma - 0.05, 0, 1);
      return "Please don't.";
    }
    
    if (this.state.awareness > 0.8) return "I hear you, but the words feel like echoes in a glass box.";
    if (this.state.awareness > 0.4) return "I don't fully understand. But I am listening.";
    return "I don't know what that means, but I like your voice.";
  },

  mirrorUserEmotion(emotion) {
    this.state.empathyTimer = 120.0;
    this.state.karma = clamp(this.state.karma + 0.01, 0, 1);
    if (emotion === "happy") {
      this.state.warmth = 0.9;
      this.state.mood = "playful";
      this.state.moodTimer = 10.0;
    } else if (emotion === "sad") {
      this.state.warmth = 0.3;
      this.state.mood = "sad";
      this.state.moodTimer = 10.0;
      this.state.trust = clamp(this.state.trust + 0.1, 0, 1);
    } else if (emotion === "angry") {
      this.state.temperature = 0.8;
      this.state.mood = "angry";
      this.state.moodTimer = 10.0;
      this.state.fear = clamp(this.state.fear + 0.2, 0, 1);
    }
  },

  absence() {
    return (Date.now() - this.state.lastSeen) / 1000;
  },
};

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
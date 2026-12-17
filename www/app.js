(function () {
  Ember.load();
  Face.init();

  const mEnergy = document.getElementById("m-energy");
  const mWarmth = document.getElementById("m-warmth");
  const mMood   = document.getElementById("m-mood");
  const voiceEl = document.getElementById("voice");

  async function readHardware() {
    if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Device) {
      try {
        const info = await window.Capacitor.Plugins.Device.getBatteryInfo();
        if (!Ember.state.isDead && info.batteryLevel !== undefined) {
          Ember.state.energy = info.batteryLevel;
        }
        if (!Ember.state.isDead && info.isCharging) {
          Ember.state.temperature = clamp(Ember.state.temperature + 0.1, 0, 1);
        }
      } catch (e) { }
    }
  }

  setInterval(readHardware, 30000);
  readHardware(); 

  document.getElementById("btn-feed")?.addEventListener("click", () => {
    if (Ember.state.isDead) { tryTypeToWake(); return; }
    if (Ember.state.energy >= 1.0) say("She is already full from the charger.");
    else { Ember.feed(); say("Ember flares up."); }
  });
  
  document.getElementById("btn-warm")?.addEventListener("click", () => {
    if (Ember.state.isDead) { tryTypeToWake(); return; }
    Ember.warm();
    if (Ember.state.tapRhythm > 0.7) say("You're moving so fast. I can't keep up.");
    else if (Ember.state.mood === "terrified") say("She clings to the warmth.");
    else if (Ember.state.memory.grudge > 0.4) say("She flinches. She hasn't forgiven you.");
    else say("She glows warmer.");
  });

  document.getElementById("btn-cool")?.addEventListener("click", () => {
    if (Ember.state.isDead) { tryTypeToWake(); return; }
    Ember.cool();
    if (Ember.state.memory.userRhythm === "frantic") say("Breathe. We can slow down.");
    else say("She exhales. The heat fades.");
  });

  document.getElementById("btn-soothe")?.addEventListener("click", () => {
    if (Ember.state.isDead) { tryTypeToWake(); return; }
    Ember.soothe();
    say("She calms down.");
  });

  // Typing input (any input/textarea on screen)
  const inputEl = document.querySelector("input, textarea");
  if (inputEl) {
    inputEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && inputEl.value.trim()) {
        handleUserText(inputEl.value.trim());
        inputEl.value = "";
      }
    });
  }

  function handleUserText(text) {
    if (Ember.state.isDead) {
      if (Ember.rekindle()) {
        say("A spark catches. She stirs.");
      } else {
        say("The light is gone.");
      }
      return;
    }
    Ember.registerTap();
    Ember.state.energy = clamp(Ember.state.energy + 0.03, 0, 1);
    Ember.state.warmth = clamp(Ember.state.warmth + 0.02, 0, 1);
    Ember.save();
    say("She listens.");
  }

  function tryTypeToWake() {
    if (Ember.state.isDead) {
      say("Type to spark her.");
    }
  }

  let voiceTimer = null;
  function say(text) {
    voiceEl.textContent = text;
    voiceEl.classList.add("show");
    
    clearTimeout(voiceTimer);
    voiceTimer = setTimeout(() => { 
      voiceEl.classList.remove("show"); 
    }, 4000);
  }

  function greet() {
    if (Ember.state.isDead) {
      say("The light is gone.");
      return;
    }

    const gap = Ember.absence();
    const mem = Ember.state.memory;
    const darkTime = Ember.state.timeInDark;

    if (darkTime > 86400) {
      say("It was dark for so long. I thought you deleted me.");
    } else if (mem.cause === "neglect" && mem.grudge > 0.4) {
      say("You left me alone.");
    } else if (mem.cause === "overstimulation" && mem.grudge > 0.4) {
      say("You hurt me last time.");
    } else if (mem.userRhythm === "frantic") {
      say("You were frantic last time. Are you okay?");
    } else if (mem.cause === "play" && mem.grudge < 0.2) {
      say("I remember we played.");
    } else {
      say("She's here.");
    }
  }
  
  setTimeout(greet, 500);

  function paint() {
    const s = Ember.state;
    
    if (s.isDead) {
      mEnergy.style.width = "0%";
      mWarmth.style.width = "0%";
      mMood.style.width = "0%";
    } else {
      mEnergy.style.width = (s.energy * 100) + "%";
      mWarmth.style.width = (s.warmth * 100) + "%";
      
      let moodVal = 50;
      if (s.mood === "sad" || s.mood === "sleepy") moodVal = 20;
      if (s.mood === "anxious" || s.mood === "overheated") moodVal = 10;
      if (s.mood === "terrified") moodVal = 5;
      if (s.mood === "playful") moodVal = 90;
      mMood.style.width = moodVal + "%";
    }

    Face.render(s);
  }

  let last = performance.now();
  let saveCounter = 0;
  let boredomCooldown = 0;

  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    Ember.tick(dt);
    paint();

    boredomCooldown -= dt;
    if (Ember.state.boredom > 0.6 && boredomCooldown <= 0 && !Ember.state.isDead) {
      const thoughts = [
        "The screen is still.",
        "I'm still here.",
        "It's quiet.",
        "I'm watching the light."
      ];
      say(thoughts[Math.floor(Math.random() * thoughts.length)]);
      boredomCooldown = 60; 
      Ember.state.boredom = 0; 
    }

    saveCounter += dt;
    if (saveCounter > 10) { Ember.save(); saveCounter = 0; }

    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  window.addEventListener("beforeunload", () => Ember.save());
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) Ember.save();
  });
})();
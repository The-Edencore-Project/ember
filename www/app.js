(function () {
  Ember.load();
  Face.init();

  const mEnergy = document.getElementById("m-energy");
  const mWarmth = document.getElementById("m-warmth");
  const mMood   = document.getElementById("m-mood");
  const voiceEl = document.getElementById("voice");

  // --- HARDWARE: BATTERY & TEMPERATURE ---
  async function readHardware() {
    if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Device) {
      try {
        const info = await window.Capacitor.Plugins.Device.getBatteryInfo();
        if (info.batteryLevel !== undefined) {
          Ember.state.energy = info.batteryLevel; 
        }
        // Plugin provides battery temperature in Celsius sometimes, or battery state
        if (info.batteryState === "full" || info.isCharging) {
           // If charging, assume device is warm
           Ember.state.temperature = clamp(Ember.state.temperature + 0.1, 0, 1);
        }
      } catch (e) {
        console.log("Hardware read failed", e);
      }
    }
  }

  setInterval(readHardware, 30000);
  readHardware(); 

  // --- ACTIONS ---
  document.getElementById("btn-feed").addEventListener("click", () => {
    if (Ember.state.energy >= 1.0) {
      say("She is already full from the charger.");
    } else {
      Ember.feed();
      say("Ember flares up.");
    }
  });
  
  document.getElementById("btn-warm").addEventListener("click", () => {
    Ember.warm();
    if (Ember.state.mood === "overheated") say("She recoils. It's too hot.");
    else if (Ember.state.mood === "anxious") say("Stop poking me!");
    else if (Ember.state.mood === "sleepy") say("She grumbles in her sleep.");
    else if (Ember.state.mood === "playful") say("She spins wildly!");
    else say("She glows warmer.");
  });
  
  document.getElementById("btn-rest").addEventListener("click", () => {
    Ember.rest();
    say("She settles into a soft flicker.");
  });

  let voiceTimer = null;
  function say(text) {
    voiceEl.style.opacity = "1";
    voiceEl.textContent = text;
    clearTimeout(voiceTimer);
    voiceTimer = setTimeout(() => { voiceEl.style.opacity = "0.2"; }, 4000);
  }

  function greet() {
    const gap = Ember.absence();
    if (Ember.state.mood === "sad") say("She is dim. She looks like she missed you, or she's mad.");
    else if (gap > 86400) say("She sparks. It's been a day.");
    else say("She's here.");
  }
  greet();

  function paint() {
    const s = Ember.state;
    mEnergy.style.width = (s.energy * 100) + "%";
    mWarmth.style.width = (s.warmth * 100) + "%";
    
    let moodVal = 50;
    if (s.mood === "sad" || s.mood === "sleepy") moodVal = 20;
    if (s.mood === "anxious" || s.mood === "overheated") moodVal = 10;
    if (s.mood === "playful") moodVal = 90;
    mMood.style.width = moodVal + "%";

    Face.render(s);
  }

  let last = performance.now();
  let saveCounter = 0;

  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    Ember.tick(dt);
    paint();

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
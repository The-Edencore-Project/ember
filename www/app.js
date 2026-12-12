// Ember's wiring — tick loop, HUD, actions, voice.

(function () {
  Ember.load();

  // --- HUD refs ---
  const mEnergy = document.getElementById("m-energy");
  const mWarmth = document.getElementById("m-warmth");
  const mMood   = document.getElementById("m-mood");
  const voiceEl = document.getElementById("voice");

  // --- Actions ---
  document.getElementById("btn-feed").addEventListener("click", () => {
    Ember.feed();
    say("Ember brightens.");
  });
  document.getElementById("btn-warm").addEventListener("click", () => {
    Ember.warm();
    say("She leans in.");
  });
  document.getElementById("btn-rest").addEventListener("click", () => {
    Ember.rest();
    say("She settles.");
  });

  // --- Voice (last line shown) ---
  let voiceTimer = null;
  function say(text) {
    voiceEl.style.opacity = "1";
    voiceEl.textContent = text;
    clearTimeout(voiceTimer);
    voiceTimer = setTimeout(() => { voiceEl.style.opacity = "0.2"; }, 4000);
  }

  // --- Greeting on return ---
  function greet() {
    const gap = Ember.absence(); // seconds since last save (loaded state)
    if (gap > 86400)      say("She looks up. It's been a day.");
    else if (gap > 3600)  say("She stirs. You were gone a while.");
    else if (gap > 300)   say("She notices you.");
    else                  say("She's here.");
  }
  greet();

  // --- HUD update ---
  function paint() {
    const s = Ember.state;
    mEnergy.style.width = (s.energy * 100) + "%";
    mWarmth.style.width = (s.warmth * 100) + "%";
    mMood.style.width   = (s.mood   * 100) + "%";
    Face.render(s);
  }

  // --- Tick loop (60fps, real dt) ---
  let last = performance.now();
  let saveCounter = 0;

  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000); // seconds, clamped
    last = now;

    Ember.tick(dt);
    paint();

    saveCounter += dt;
    if (saveCounter > 10) { Ember.save(); saveCounter = 0; }

    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  // --- Save on exit ---
  window.addEventListener("beforeunload", () => Ember.save());
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) Ember.save();
  });
})();
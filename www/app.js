// Ember's wiring — tick loop, HUD, actions, voice.

(function () {
  Ember.load();

  // Initialize the new SVG face
  Face.init();

  const mEnergy = document.getElementById("m-energy");
  const mWarmth = document.getElementById("m-warmth");
  const mMood   = document.getElementById("m-mood");
  const voiceEl = document.getElementById("voice");

  document.getElementById("btn-feed").addEventListener("click", () => {
    Ember.feed();
    say("Ember flares up.");
  });
  document.getElementById("btn-warm").addEventListener("click", () => {
    Ember.warm();
    say("She glows warmer.");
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
    if (Ember.state.energy < 0.2) {
      say("She is barely a flicker. She needs energy.");
    } else if (gap > 86400) {
      say("She sparks. It's been a day.");
    } else if (gap > 3600) {
      say("She stirs from the ash.");
    } else if (gap > 300) {
      say("She notices you.");
    } else {
      say("She's here.");
    }
  }
  greet();

  function paint() {
    const s = Ember.state;
    mEnergy.style.width = (s.energy * 100) + "%";
    mWarmth.style.width = (s.warmth * 100) + "%";
    mMood.style.width   = (s.mood   * 100) + "%";
    
    // Pass state to the new SVG renderer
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
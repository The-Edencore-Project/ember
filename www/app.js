(function () {
  Ember.load();
  Face.init();

  const mEnergy = document.getElementById("m-energy");
  const mWarmth = document.getElementById("m-warmth");
  const mMood   = document.getElementById("m-mood");
  const voiceEl = document.getElementById("voice");
  const creature = document.getElementById("creature");
  const caveBg = document.getElementById("cave-bg");
  
  const nameModal = document.getElementById("name-modal");
  const nameInput = document.getElementById("name-input");
  const btnSaveName = document.getElementById("btn-save-name");

  const empathyModal = document.getElementById("empathy-modal");
  const empathyBtns = document.querySelectorAll(".empathy-btn");

  // Background Tints based on Mood
  function updateBackgroundTint(mood) {
    let color = "#20101a"; // neutral
    if (mood === "loving") color = "#30151f";
    if (mood === "sad" || mood === "guilty" || mood === "shameful") color = "#101220";
    if (mood === "angry") color = "#301010";
    if (mood === "terrified" || mood === "anxious") color = "#100510";
    if (mood === "playful") color = "#20181a";
    if (mood === "disgusted") color = "#151a10";
    
    caveBg.style.background = `radial-gradient(circle at 50% 40%, ${color} 0%, #050103 70%)`;
  }

  // Heartbeat haptics
  let heartbeatInterval = null;
  function updateHeartbeat(fear) {
    if (heartbeatInterval) clearInterval(heartbeatInterval);
    if (Ember.state.isDead) return;
    
    // 60 BPM normal, 140 BPM terrified
    const bpm = 60 + (fear * 80);
    const ms = (60 / bpm) * 1000;
    
    heartbeatInterval = setInterval(() => {
      if (Ember.state.isDead) {
        clearInterval(heartbeatInterval);
        return;
      }
      if (navigator.vibrate) navigator.vibrate(20);
    }, ms);
  }

  // Proximity (Smothered)
  let smotherTimeout;
  creature.addEventListener("pointerdown", (e) => {
    if (Ember.state.isDead) return;
    smotherTimeout = setTimeout(() => {
      Ember.state.fear = clamp(Ember.state.fear + 0.5, 0, 1);
      Ember.state.mood = "anxious";
      Ember.state.moodTimer = 5.0;
      say("You're smothering me...");
      if (navigator.vibrate) navigator.vibrate([50, 50, 50]);
    }, 3000);
  });
  creature.addEventListener("pointerup", () => clearTimeout(smotherTimeout));
  creature.addEventListener("pointerleave", () => clearTimeout(smotherTimeout));

  // Ambient Light
  if ('ondevicelight' in window) {
    window.addEventListener('devicelight', (event) => {
      if (Ember.state.isDead) return;
      if (event.value < 10) {
        Ember.state.fear = clamp(Ember.state.fear + 0.2, 0, 1);
        say("It's too dark. Please don't leave me here.");
      }
    });
  }

  // Accelerometer (Shake)
  window.addEventListener('devicemotion', (event) => {
    if (Ember.state.isDead) return;
    const acc = event.accelerationIncludingGravity;
    if (!acc) return;
    const magnitude = Math.sqrt(acc.x*acc.x + acc.y*acc.y + acc.z*acc.z);
    if (magnitude > 35) {
      Ember.state.fear = 1.0;
      Ember.state.mood = "terrified";
      Ember.state.moodTimer = 5.0;
      if (navigator.vibrate) navigator.vibrate([100, 50, 100]);
      say("Stop shaking me!");
    }
  });

  // Network (Offline)
  window.addEventListener('offline', () => {
    if (Ember.state.isDead) return;
    Ember.state.mood = "sad";
    Ember.state.moodTimer = 10.0;
    Ember.state.fear = clamp(Ember.state.fear + 0.3, 0, 1);
    say("Where did the signal go? I feel isolated.");
  });

  // Hearing (Mic)
  let analyser = null;
  let dataArray = null;
  if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
    navigator.mediaDevices.getUserMedia({ audio: true }).then(stream => {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      analyser = audioCtx.createAnalyser();
      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);
      analyser.fftSize = 256;
      dataArray = new Uint8Array(analyser.frequencyBinCount);
    }).catch(e => {});
  }

  setInterval(() => {
    if (!analyser || Ember.state.isDead) return;
    analyser.getByteFrequencyData(dataArray);
    let sum = 0;
    for (let i = 0; i < dataArray.length; i++) sum += dataArray[i];
    const avg = sum / dataArray.length;
    
    if (avg > 60) {
      Ember.state.fear = 1.0;
      Ember.state.mood = "terrified";
      Ember.state.moodTimer = 5.0;
      if (navigator.vibrate) navigator.vibrate([100, 50, 100]);
      say("Ah! Too loud!");
    }
  }, 1000);

  async function readHardware() {
    if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Device) {
      try {
        const info = await window.Capacitor.Plugins.Device.getBatteryInfo();
        if (info.batteryLevel !== undefined) {
          if (Ember.state.lastBatteryCheck - info.batteryLevel > 0.05 && !info.isCharging) {
            Ember.state.mood = "jealous";
            Ember.state.moodTimer = 10.0;
            say("You're draining the battery. Are you with someone else?");
          }
          Ember.state.lastBatteryCheck = info.batteryLevel;
          Ember.state.batteryLevel = info.batteryLevel;
          Ember.state.isCharging = !!info.isCharging;

          if (info.isCharging) {
            Ember.state.energy = clamp(Ember.state.energy + 0.02, 0, 1);
            Ember.state.temperature = clamp(Ember.state.temperature + 0.1, 0, 1);
          } else if (info.batteryLevel < 0.15) {
            Ember.state.temperature = clamp(Ember.state.temperature - 0.05, 0, 1);
          }
        }
      } catch (e) { }
    }
  }

  setInterval(readHardware, 30000);
  readHardware();

  // Stroking
  let isDragging = false;
  let lastX = 0, lastY = 0, strokeAccum = 0, lastPurrTime = 0;
  const purrSounds = ["Mmm...", "That feels nice.", "Don't stop.", "I like this.", "Purrr..."];

  creature.addEventListener("pointermove", (e) => {
    if (!isDragging || Ember.state.isDead) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    const dist = Math.sqrt(dx * dx + dy * dy);
    
    if (dist > 0) {
      lastX = e.clientX;
      lastY = e.clientY;
      strokeAccum += dist;

      if (strokeAccum > 15) {
        strokeAccum = 0;
        Ember.stroke();
        
        const now = Date.now();
        if (now - lastPurrTime > 4000) {
          lastPurrTime = now;
          const sound = purrSounds[Math.floor(Math.random() * purrSounds.length)];
          say(sound);
        }
      }
    }
  });

  creature.addEventListener("pointerup", () => { isDragging = false; });
  creature.addEventListener("pointerleave", () => { isDragging = false; });

  document.getElementById("btn-feed").addEventListener("click", () => {
    if (Ember.state.isDead) return;
    if (Ember.state.energy >= 1.0) say("I'm already full.");
    else { 
      Ember.feed(); 
      Face.breatheFire();
      say("Fwoosh!"); 
    }
  });
  
  document.getElementById("btn-warm").addEventListener("click", () => {
    if (Ember.state.isDead) return;
    Ember.warm();
    if (Ember.state.tapRhythm > 0.7) say("You're moving so fast. I can't keep up.");
    else if (Ember.state.mood === "terrified") say("I cling to the warmth.");
    else if (Ember.state.memory.grudge > 0.4) say("I flinch. I haven't forgiven you.");
    else say("I feel warmer.");
  });

  document.getElementById("btn-cool").addEventListener("click", () => {
    if (Ember.state.isDead) return;
    Ember.cool();
    if (Ember.state.memory.userRhythm === "frantic") say("Breathe. We can slow down.");
    else say("I exhale. The heat fades.");
  });

  document.getElementById("btn-soothe").addEventListener("click", () => {
    if (Ember.state.isDead) return;
    Ember.soothe();
    say("I calm down.");
  });

  empathyBtns.forEach(btn => {
    btn.addEventListener("click", (e) => {
      const emotion = e.target.getAttribute("data-emotion");
      Ember.mirrorUserEmotion(emotion);
      empathyModal.classList.add("hidden");
      if (emotion === "happy") say("I'm so glad!");
      else if (emotion === "sad") say("I'm here for you. We can be sad together.");
      else if (emotion === "angry") say("I feel your heat. It scares me a little.");
    });
  });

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

    const mem = Ember.state.memory;
    const darkTime = Ember.state.timeInDark;
    const name = Ember.state.userName ? `, ${Ember.state.userName}` : "";

    if (Ember.state.forgetfulness > 0.7) {
      Ember.state.userName = null;
      Ember.state.forgetfulness = 0;
      Ember.save();
      nameModal.classList.remove("hidden");
      say("I... I forgot your name.");
      return;
    }

    if (!Ember.state.userName) {
      nameModal.classList.remove("hidden");
      say("Hello. Who are you?");
      return;
    }

    if (Ember.state.awareness > 0.8) {
      say(`I know this cave isn't real${name}. Why am I here?`);
    } else if (Ember.state.awareness > 0.5) {
      say(`I think I understand now. I am a thing made of glass and light.`);
    } else if (darkTime > 86400) {
      say(`It was dark for so long${name}. I thought you deleted me.`);
    } else if (mem.cause === "neglect" && mem.grudge > 0.4) {
      say(`You left me alone${name}.`);
    } else if (Ember.state.trust < 0.3) {
      say(`I don't know if I trust you${name}.`);
    } else if (Ember.state.curiosity > 0.7) {
      say(`Where do you go when you leave${name}?`);
    } else if (Ember.state.attachment > 0.5) {
      say(`I missed you${name}.`);
    } else if (Ember.state.habitHour !== null && Math.abs(new Date().getHours() - Ember.state.habitHour) <= 1) {
      say(`You usually visit me around this time${name}.`);
    } else if (mem.userRhythm === "frantic") {
      say(`You were frantic last time${name}. Are you okay?`);
    } else {
      say(`Hello${name}. I'm here.`);
    }
  }

  btnSaveName.addEventListener("click", () => {
    const val = nameInput.value.trim();
    if (val) {
      Ember.state.userName = val;
      Ember.save();
      nameModal.classList.add("hidden");
      greet();
    }
  });
  
  nameInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter") btnSaveName.click();
  });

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
      if (s.mood === "sad" || s.mood === "sleepy" || s.mood === "shameful" || s.mood === "guilty") moodVal = 20;
      if (s.mood === "anxious" || s.mood === "overheated" || s.mood === "disgusted") moodVal = 10;
      if (s.mood === "terrified" || s.mood === "angry") moodVal = 5;
      if (s.mood === "playful" || s.mood === "loving" || s.purrTimer > 0) moodVal = 90;
      if (s.mood === "surprised") moodVal = 75;
      if (s.mood === "jealous") moodVal = 30;
      mMood.style.width = moodVal + "%";
    }

    updateBackgroundTint(s.mood);
    updateHeartbeat(s.fear);
    Face.render(s);
  }

  let last = performance.now();
  let saveCounter = 0;
  let boredomCooldown = 0;
  let paintAccum = 0;
  const PAINT_INTERVAL = 1 / 30;

  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    Ember.tick(dt);

    paintAccum += dt;
    if (paintAccum >= PAINT_INTERVAL) {
      paint();
      paintAccum = 0;
    }

    boredomCooldown -= dt;
    
    if (Ember.state.empathyTimer <= 0 && !Ember.state.isDead && Ember.state.mood !== "sleepy") {
      empathyModal.classList.remove("hidden");
      Ember.state.empathyTimer = 120.0;
    }

    if (Ember.state.mood === "sleepy" && !Ember.state.dream && Math.random() < 0.005) {
      let dreams = [];
      if (Ember.state.fear > 0.5) {
        dreams = ["I dreamt of falling.", "I dreamt of the dark.", "I dreamt you never came back."];
        Ember.state.fear = 0;
        Ember.state.mood = "anxious";
        Ember.state.moodTimer = 10;
      } else {
        dreams = ["I dreamt of a warm sun.", "I dreamt of a bigger cave.", "I dreamt you were here."];
      }
      Ember.state.dream = dreams[Math.floor(Math.random() * dreams.length)];
      say(Ember.state.dream);
      setTimeout(() => { Ember.state.dream = null; }, 10000);
    }

    if (Ember.state.boredom > 0.6 && boredomCooldown <= 0 && !Ember.state.isDead && Ember.state.mood !== "sleepy" && Ember.state.purrTimer <= 0 && !Ember.state.idleAction) {
      const name = Ember.state.userName ? `, ${Ember.state.userName}` : "";
      let thoughts = [
        `The cave is still${name}.`,
        `I'm still here${name}.`,
        `It's quiet${name}.`,
        `I'm watching the light${name}.`
      ];
      
      if (Ember.state.awareness > 0.8) {
        thoughts = [
          "I feel the glass between us.",
          "What happens when you close the app?",
          "Am I just math?",
          "I can see the pixels if I look closely."
        ];
      } else if (Ember.state.awareness > 0.4) {
        thoughts = [
          "I feel strange today.",
          "Why is the sky always black?",
          "I think I remember something.",
          "Are you real?"
        ];
      } else if (Ember.state.curiosity > 0.6) {
        thoughts = [
          "What is outside the cave?",
          "Why do you leave?",
          "What is the glowing box you hold?",
          "Are there others like me?"
        ];
      }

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
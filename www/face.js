const Face = {
  flameBody: null,
  mouth: null,
  eyeL: null,
  eyeR: null,
  eyeClosedL: null,
  eyeClosedR: null,
  browL: null,
  browR: null,
  cheeks: null,
  group: null,
  flameRig: null,
  flameWrap: null,
  tail: null,
  leftArm: null,
  rightArm: null,
  leftLeg: null,
  rightLeg: null,
  fireBreath: null,
  sleepZ: null,

  init() {
    this.flameBody = document.getElementById("flame-body");
    this.mouth = document.getElementById("mouth");
    this.eyeL = document.getElementById("eye-left-open");
    this.eyeR = document.getElementById("eye-right-open");
    this.eyeClosedL = document.getElementById("eye-left-closed");
    this.eyeClosedR = document.getElementById("eye-right-closed");
    this.browL = document.getElementById("brow-left");
    this.browR = document.getElementById("brow-right");
    this.cheeks = document.getElementById("cheeks");
    this.group = document.getElementById("face-group");
    this.flameRig = document.getElementById("flame-rig");
    this.flameWrap = document.getElementById("flame");
    this.tail = document.getElementById("tail");
    this.leftArm = document.getElementById("left-arm");
    this.rightArm = document.getElementById("right-arm");
    this.leftLeg = document.getElementById("left-leg");
    this.rightLeg = document.getElementById("right-leg");
    this.fireBreath = document.getElementById("fire-breath");
    this.sleepZ = document.getElementById("sleep-z");
  },

  breatheFire() {
    if (!this.fireBreath) return;
    this.fireBreath.classList.remove("hidden");
    this.fireBreath.classList.remove("breathing");
    void this.fireBreath.offsetWidth;
    this.fireBreath.classList.add("breathing");
    setTimeout(() => {
      this.fireBreath.classList.add("hidden");
    }, 600);
  },

  render(state) {
    if (!this.flameBody) this.init();

    const { energy, warmth, mood, temperature, tapRhythm, reliefTimer, isDead, glitchTimer, growth, isBlinking, purrTimer, idleAction } = state;

    if (isDead) {
      this.flameWrap.classList.add("dead");
      this.flameWrap.classList.remove("relief", "glitch", "purr");
      this.flameRig.style.transform = "";
      this.flameWrap.style.filter = "";
      this.flameWrap.style.opacity = "";
      this.tail.classList.remove("wag");
      this.sleepZ.classList.remove("show");
      this.mouth.setAttribute("d", "M 45 95 L 55 95");
      this.eyeL.style.opacity = 0;
      this.eyeR.style.opacity = 0;
      this.eyeClosedL.style.opacity = 1;
      this.eyeClosedR.style.opacity = 1;
      this.cheeks.style.opacity = 0;
      return;
    } else {
      this.flameWrap.classList.remove("dead");
    }

    if (glitchTimer > 0) this.flameWrap.classList.add("glitch");
    else this.flameWrap.classList.remove("glitch");

    if (reliefTimer > 0) this.flameWrap.classList.add("relief");
    else this.flameWrap.classList.remove("relief");

    if (purrTimer > 0) this.flameWrap.classList.add("purr");
    else this.flameWrap.classList.remove("purr");

    if (mood === "sleepy" && purrTimer <= 0) {
      this.sleepZ.classList.add("show");
    } else {
      this.sleepZ.classList.remove("show");
    }

    let scaleY = (0.6 + (energy * 0.4)) * growth.baseScale;
    let scaleX = (0.8 + (warmth * 0.2)) * growth.baseScale;

    let droop = energy < 0.3 ? 10 : 0;
    let jitter = 0;

    if (mood === "anxious" || mood === "overheated" || mood === "terrified" || mood === "angry" || mood === "disgusted") {
      jitter = (Math.random() * 6 - 3) * (1 + tapRhythm);
      scaleX *= 0.8;
    }
    if (mood === "overheated") { scaleY *= 1.2; }
    if (mood === "sleepy") { scaleY *= 0.8; droop = 15; }
    if (mood === "terrified") { scaleY *= 0.6; scaleX *= 0.6; droop = 20; }
    if (mood === "shameful" || mood === "guilty") { droop = 25; scaleY *= 0.8; }

    this.flameRig.style.transform =
      `translateY(${droop}px) translateX(${jitter}px) scale(${scaleX}, ${scaleY})`;

    let brightness = 0.6 + (energy * 0.4);
    let hueShift = (temperature - 0.5) * -60;
    let saturate = 1.0 + (temperature * 0.5);

    if (mood === "terrified" || mood === "sad" || mood === "shameful" || mood === "guilty") brightness *= 0.5;
    if (mood === "loving") { hueShift = -20; brightness = 1.2; saturate = 1.5; }
    if (mood === "angry") { hueShift = 30; saturate = 1.8; brightness = 1.0; }
    brightness += tapRhythm * 0.2;

    this.flameWrap.style.filter = `hue-rotate(${hueShift}deg) saturate(${saturate}) brightness(${brightness})`;
    this.flameWrap.style.opacity = energy < 0.1 ? 0.3 : 1.0;

    if (mood === "playful" || mood === "loving" || purrTimer > 0) {
      this.tail.classList.add("wag");
    } else {
      this.tail.classList.remove("wag");
    }

    let eyeScaleX = 1, eyeScaleY = 1;
    let pupilScale = 1;
    let browLOpacity = 0, browROpacity = 0;
    let browLTransform = "", browRTransform = "";
    let armLTransform = "", armRTransform = "";
    let legLTransform = "", legRTransform = "";
    let mouthPath = "M 45 95 Q 50 100 55 95";
    let cheekOpacity = 0;

    if (mood === "playful") {
      eyeScaleY = 0.8;
      mouthPath = "M 40 95 Q 50 110 60 95";
      armLTransform = "rotate(30, 20, 90)";
      armRTransform = "rotate(-30, 80, 90)";
      cheekOpacity = 0.8;
    } else if (mood === "sad" || mood === "guilty" || mood === "shameful") {
      eyeScaleY = 0.8;
      pupilScale = 0.8;
      browLOpacity = 1; browROpacity = 1;
      browLTransform = "rotate(20, 34, 61)";
      browRTransform = "rotate(-20, 66, 61)";
      mouthPath = "M 45 100 Q 50 95 55 100";
      armLTransform = "rotate(-20, 20, 90)";
      armRTransform = "rotate(20, 80, 90)";
    } else if (mood === "angry") {
      eyeScaleY = 1;
      pupilScale = 0.8;
      browLOpacity = 1; browROpacity = 1;
      browLTransform = "rotate(-30, 34, 61)";
      browRTransform = "rotate(30, 66, 61)";
      mouthPath = "M 45 100 L 55 100";
    } else if (mood === "terrified") {
      eyeScaleX = 1.2; eyeScaleY = 1.2;
      pupilScale = 0.4;
      browLOpacity = 1; browROpacity = 1;
      browLTransform = "rotate(20, 34, 61)";
      browRTransform = "rotate(-20, 66, 61)";
      mouthPath = "M 45 100 Q 50 105 55 100";
    } else if (mood === "loving") {
      eyeScaleY = 0.6;
      mouthPath = "M 40 95 Q 50 110 60 95";
      cheekOpacity = 1;
    } else if (mood === "sleepy" || purrTimer > 0) {
      eyeScaleY = 0.1;
      mouthPath = "M 45 95 Q 50 98 55 95";
      if (purrTimer > 0) cheekOpacity = 0.6;
    } else if (mood === "anxious" || mood === "overheated" || mood === "jealous") {
      eyeScaleX = 1.1; eyeScaleY = 1.1;
      pupilScale = 0.6;
      browLOpacity = 1; browROpacity = 1;
      browLTransform = "rotate(10, 34, 61)";
      browRTransform = "rotate(-10, 66, 61)";
      mouthPath = "M 45 98 Q 50 96 55 98";
    } else if (mood === "surprised") {
      eyeScaleX = 1.3; eyeScaleY = 1.3;
      pupilScale = 0.5;
      mouthPath = "M 45 95 A 5 5 0 1 0 55 95 A 5 5 0 1 0 45 95";
    } else if (mood === "disgusted") {
      eyeScaleY = 0.6;
      pupilScale = 0.8;
      browLOpacity = 1; browROpacity = 1;
      browLTransform = "rotate(-15, 34, 61)";
      browRTransform = "rotate(15, 66, 61)";
      mouthPath = "M 42 98 Q 46 102 50 98 Q 54 102 58 98";
    }

    if (idleAction === "yawn") {
      mouthPath = "M 45 95 A 5 8 0 1 0 55 95 A 5 8 0 1 0 45 95";
      armLTransform = "rotate(60, 20, 90)";
      armRTransform = "rotate(-60, 80, 90)";
      eyeScaleY = 0.1;
    }

    let offsetX = 0;
    if (idleAction === "look-left") offsetX = -3;
    if (idleAction === "look-right") offsetX = 3;

    this.eyeL.style.transform = `translateX(${offsetX}px) scale(${eyeScaleX}, ${eyeScaleY})`;
    this.eyeR.style.transform = `translateX(${offsetX}px) scale(${eyeScaleX}, ${eyeScaleY})`;
    
    const pupilL = this.eyeL.querySelector('.pupil');
    const pupilR = this.eyeR.querySelector('.pupil');
    const hLs = this.eyeL.querySelectorAll('.highlight');
    const hRs = this.eyeR.querySelectorAll('.highlight');

    if (pupilL) pupilL.style.transform = `scale(${pupilScale})`;
    if (pupilR) pupilR.style.transform = `scale(${pupilScale})`;
    
    const showHighlights = pupilScale > 0.5 && eyeScaleY > 0.5;
    hLs.forEach(h => h.style.opacity = showHighlights ? 1 : 0);
    hRs.forEach(h => h.style.opacity = showHighlights ? 1 : 0);

    // Blink / Sleep Swap
    const blinking = isBlinking && mood !== "terrified" && mood !== "surprised";
    if (blinking || purrTimer > 0 || mood === "sleepy") {
      this.eyeL.style.opacity = 0;
      this.eyeR.style.opacity = 0;
      this.eyeClosedL.style.opacity = 1;
      this.eyeClosedR.style.opacity = 1;
    } else {
      this.eyeL.style.opacity = 1;
      this.eyeR.style.opacity = 1;
      this.eyeClosedL.style.opacity = 0;
      this.eyeClosedR.style.opacity = 0;
    }

    this.browL.style.opacity = browLOpacity;
    this.browR.style.opacity = browROpacity;
    this.browL.style.transform = browLTransform;
    this.browR.style.transform = browRTransform;

    this.cheeks.style.opacity = cheekOpacity;

    this.leftArm.style.transform = armLTransform;
    this.rightArm.style.transform = armRTransform;
    this.leftLeg.style.transform = legLTransform;
    this.rightLeg.style.transform = legRTransform;

    this.mouth.setAttribute("d", mouthPath);
  },
};
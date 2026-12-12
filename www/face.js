const Face = {
  flameBody: null,
  mouth: null,
  eyes: [],
  group: null,
  flameWrap: null,

  init() {
    this.flameBody = document.getElementById("flame-body");
    this.mouth = document.getElementById("mouth");
    this.eyes = document.querySelectorAll(".eye");
    this.group = document.getElementById("face-group");
    this.flameWrap = document.getElementById("flame");
  },

  render(state) {
    if (!this.flameBody) this.init();

    const { energy, warmth, mood, temperature, tapRhythm, reliefTimer, isDead, glitchTimer, growth } = state;

    // FINITUDE: She is dead
    if (isDead) {
      this.flameWrap.classList.add("dead");
      this.flameWrap.classList.remove("relief", "glitch");
      this.mouth.setAttribute("d", "M 45 115 Q 50 115 55 115");
      this.eyes.forEach(e => e.style.transform = "scale(0)");
      return;
    } else {
      this.flameWrap.classList.remove("dead");
    }

    // UNPREDICTABILITY: Glitch
    if (glitchTimer > 0) {
      if (!this.flameWrap.classList.contains("glitch")) {
        this.flameWrap.classList.add("glitch");
      }
    } else {
      this.flameWrap.classList.remove("glitch");
    }

    // RELIEF
    if (reliefTimer > 0) {
      if (!this.flameWrap.classList.contains("relief")) {
        this.flameWrap.classList.add("relief");
      }
    } else {
      this.flameWrap.classList.remove("relief");
    }

    // GROWTH: Base scale is modified by evolution
    let scaleY = (0.6 + (energy * 0.4)) * growth.baseScale;
    let scaleX = (0.8 + (warmth * 0.2)) * growth.baseScale;
    
    let droop = energy < 0.3 ? 10 : 0;
    let jitter = 0;

    if (mood === "anxious" || mood === "overheated" || mood === "terrified") {
      jitter = (Math.random() * 6 - 3) * (1 + tapRhythm);
      scaleX *= 0.8; 
    }
    if (mood === "overheated") { scaleY *= 1.2; }
    if (mood === "sleepy") { scaleY *= 0.8; droop = 15; }
    if (mood === "terrified") { scaleY *= 0.6; scaleX *= 0.6; droop = 20; }

    this.flameWrap.style.transform = 
      `translateY(${droop}px) translateX(${jitter}px) scale(${scaleX}, ${scaleY})`;
    
    let brightness = 0.6 + (energy * 0.4);
    let hueShift = (temperature - 0.5) * -60; 
    let saturate = 1.0 + (temperature * 0.5);

    if (mood === "terrified") brightness *= 0.5;
    brightness += tapRhythm * 0.2;

    this.flameWrap.style.filter = `hue-rotate(${hueShift}deg) saturate(${saturate}) brightness(${brightness})`;
    this.flameWrap.style.opacity = energy < 0.1 ? 0.3 : 1.0;

    let eyeScale = 1.0;
    if (mood === "sad" || mood === "sleepy") eyeScale = 0.6;
    if (mood === "playful") eyeScale = 1.2;
    if (mood === "anxious" || mood === "overheated" || mood === "terrified") eyeScale = 1.5;

    this.eyes.forEach(eye => {
      eye.style.transformOrigin = `${eye.getAttribute("cx")}px ${eye.getAttribute("cy")}px`;
      eye.style.transform = `scale(${eyeScale})`;
    });

    let path = "M 42 110 Q 50 112 58 110";
    if (mood === "sad") path = "M 42 112 Q 50 105 58 112";
    if (mood === "playful") path = "M 42 108 Q 50 122 58 108";
    if (mood === "sleepy") path = "M 45 112 Q 50 115 55 112";
    if (mood === "anxious") path = "M 45 112 Q 50 108 55 112";
    if (mood === "overheated") path = "M 40 115 Q 50 100 60 115";
    if (mood === "terrified") path = "M 45 115 Q 50 115 55 115"; 
    
    this.mouth.setAttribute("d", path);
  },
};
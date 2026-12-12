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

    const { energy, warmth, mood, temperature, fear } = state;

    let scaleY = 0.6 + (energy * 0.4);
    let scaleX = 0.8 + (warmth * 0.2);
    let droop = energy < 0.3 ? 10 : 0;
    let jitter = 0;
    let shake = 0;

    if (mood === "anxious" || mood === "overheated" || mood === "terrified") {
      jitter = (Math.random() * 6 - 3);
      scaleX *= 0.8; 
    }
    if (mood === "overheated") { scaleY *= 1.2; }
    if (mood === "sleepy") { scaleY *= 0.8; droop = 15; }
    if (mood === "anxious" || mood === "terrified") shake = (Math.random() * 2 - 1);

    // If terrified, she shrinks down entirely
    if (mood === "terrified") { scaleY *= 0.6; scaleX *= 0.6; droop = 20; }

    this.flameWrap.style.transform = 
      `translateY(${droop}px) translateX(${jitter + shake}px) scale(${scaleX}, ${scaleY})`;
    
    let brightness = 0.6 + (energy * 0.4);
    let hueShift = (temperature - 0.5) * -60; 
    let saturate = 1.0 + (temperature * 0.5);

    // Fear drains color
    if (mood === "terrified") brightness *= 0.5;

    this.flameWrap.style.filter = `hue-rotate(${hueShift}deg) saturate(${saturate}) brightness(${brightness})`;
    this.flameWrap.style.opacity = energy < 0.1 ? 0.3 : 1.0;

    let eyeScale = 1.0;
    if (mood === "sad" || mood === "sleepy") eyeScale = 0.6;
    if (mood === "playful") eyeScale = 1.2;
    if (mood === "anxious" || mood === "overheated" || mood === "terrified") eyeScale = 1.5; // Wide eyes of fear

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
    if (mood === "terrified") path = "M 45 115 Q 50 115 55 115"; // Flat line of shock
    
    this.mouth.setAttribute("d", path);
  },
};
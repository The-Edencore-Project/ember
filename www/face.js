// Ember's face — an SVG flame driven by her feeling state.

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

    const { energy, warmth, mood } = state;

    // 1. SHAPE (Energy drives scale/droop)
    const scaleY = 0.6 + (energy * 0.4);
    const scaleX = 0.8 + (mood * 0.2);
    const droop = energy < 0.3 ? 10 : 0;
    const jitter = energy < 0.2 ? (Math.random() * 2 - 1) : 0; // shiver

    this.flameWrap.style.transform = 
      `translateY(${droop}px) translateX(${jitter}px) scale(${scaleX}, ${scaleY})`;
    
    // 2. BRIGHTNESS (Energy drives opacity)
    this.flameWrap.style.opacity = 0.6 + (energy * 0.4);

    // 3. EYES (Mood drives lid/size)
    const eyeScale = mood < 0.3 ? 0.5 : (mood > 0.8 ? 1.2 : 1.0);
    this.eyes.forEach(eye => {
      eye.style.transformOrigin = `${eye.getAttribute("cx")}px ${eye.getAttribute("cy")}px`;
      eye.style.transform = `scale(${eyeScale})`;
      eye.style.opacity = energy < 0.1 ? 0.3 : 1.0;
    });

    // 4. MOUTH (Mood drives the curve)
    const smileCurve = mood > 0.6 ? 8 : (mood < 0.3 ? -5 : 2);
    const path = `M 42 110 Q 50 ${110 + smileCurve} 58 110`;
    this.mouth.setAttribute("d", path);
  },
};
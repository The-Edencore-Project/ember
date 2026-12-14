const Face = {
  flameBody: null,
  mouth: null,
  eyes: [],
  group: null,
  flameRig: null,
  flameWrap: null,
  tail: null,
  wings: null,
  fireBreath: null,
  sleepZ: null,

  init() {
    this.flameBody = document.getElementById("flame-body");
    this.mouth = document.getElementById("mouth");
    this.eyes = document.querySelectorAll(".eye");
    this.group = document.getElementById("face-group");
    this.flameRig = document.getElementById("flame-rig");
    this.flameWrap = document.getElementById("flame");
    this.tail = document.getElementById("tail");
    this.wings = document.getElementById("wings");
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
      this.wings.classList.remove("flap");
      this.sleepZ.classList.remove("show");
      this.mouth.setAttribute("d", "M 45 115 Q 50 115 55 115");
      this.eyes.forEach(e => {
        e.classList.remove("blink");
        e.style.transform = "scale(0)";
      });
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

    if (mood === "anxious" || mood === "overheated" || mood === "terrified") {
      jitter = (Math.random() * 6 - 3) * (1 + tapRhythm);
      scaleX *= 0.8;
    }
    if (mood === "overheated") { scaleY *= 1.2; }
    if (mood === "sleepy") { scaleY *= 0.8; droop = 15; }
    if (mood === "terrified") { scaleY *= 0.6; scaleX *= 0.6; droop = 20; }

    this.flameRig.style.transform =
      `translateY(${droop}px) translateX(${jitter}px) scale(${scaleX}, ${scaleY})`;

    let brightness = 0.6 + (energy * 0.4);
    let hueShift = (temperature - 0.5) * -60;
    let saturate = 1.0 + (temperature * 0.5);

    if (mood === "terrified") brightness *= 0.5;
    brightness += tapRhythm * 0.2;

    this.flameWrap.style.filter = `hue-rotate(${hueShift}deg) saturate(${saturate}) brightness(${brightness})`;
    this.flameWrap.style.opacity = energy < 0.1 ? 0.3 : 1.0;

    if (mood === "playful" || purrTimer > 0) {
      this.tail.classList.add("wag");
      this.wings.classList.add("flap");
    } else if (mood === "anxious" || mood === "terrified") {
      this.tail.classList.remove("wag");
      this.wings.classList.add("flap");
    } else {
      this.tail.classList.remove("wag");
      this.wings.classList.remove("flap");
    }

    let eyeScale = 1.0;
    let eyeOffsetX = 0;

    if (mood === "sad" || mood === "sleepy") eyeScale = 0.6;
    if (mood === "playful") eyeScale = 1.2;
    if (mood === "anxious" || mood === "overheated" || mood === "terrified") eyeScale = 1.5;

    if (idleAction === "look-left") eyeOffsetX = -3;
    if (idleAction === "look-right") eyeOffsetX = 3;

    const blinking = isBlinking && mood !== "terrified";
    const forceBlink = mood === "sleepy" || purrTimer > 0;

    this.eyes.forEach(eye => {
      if (blinking || forceBlink) eye.classList.add("blink");
      else eye.classList.remove("blink");
      eye.style.transformOrigin = `${eye.getAttribute("cx")}px ${eye.getAttribute("cy")}px`;
      eye.style.transform = `translateX(${eyeOffsetX}px) scale(${eyeScale})`;
    });

    let path = "M 42 110 Q 50 112 58 110";
    if (purrTimer > 0) path = "M 40 110 Q 50 118 60 110";
    else if (idleAction === "yawn") path = "M 40 115 Q 50 100 60 115";
    else if (mood === "playful") path = "M 38 108 Q 50 128 62 108";
    else if (mood === "sad") path = "M 42 114 Q 50 105 58 114";
    else if (mood === "terrified") path = "M 42 115 Q 50 115 58 115";
    else if (mood === "anxious") path = "M 45 112 Q 50 108 55 112";
    else if (mood === "overheated") path = "M 40 115 Q 50 100 60 115";
    else if (mood === "sleepy") path = "M 45 112 Q 50 115 55 112";

    this.mouth.setAttribute("d", path);
  },
};
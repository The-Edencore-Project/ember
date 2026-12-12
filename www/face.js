// Ember's face — a single emoji, distorted by her feeling state.
// No sprite, no canvas. The emoji IS the body.

const Face = {
  el: null,

  // Map feeling → emoji + distortion
  render(state) {
    if (!this.el) this.el = document.getElementById("face");

    const { energy, warmth, mood } = state;

    // Base glyph chosen by warmth (cold → warm)
    let glyph = "🌱";
    if (warmth < 0.3)       glyph = "🥀";
    else if (warmth < 0.55) glyph = "🌿";
    else if (warmth > 0.8)  glyph = "🌺";

    // Overlay mood by swapping glyph when extreme
    if (mood < 0.2)       glyph = "😔";
    else if (mood > 0.85) glyph = "😊";

    // Energy drives pulse speed + brightness
    const brightness = 0.6 + energy * 0.5;
    const saturate   = 0.5 + warmth * 0.6;
    const hue        = (1 - warmth) * -20; // colder → hue shift

    // Withdrawal: low mood droops
    const droop = mood < 0.3 ? 4 : 0;
    const scale = 0.95 + mood * 0.08;

    // Apply
    this.el.textContent = glyph;
    this.el.style.filter =
      `brightness(${brightness}) saturate(${saturate}) hue-rotate(${hue}deg)`;
    this.el.style.transform =
      `translateY(${droop}px) scale(${scale})`;
    this.el.style.opacity = 0.55 + energy * 0.45;
  },
};
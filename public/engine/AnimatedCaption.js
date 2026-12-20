// Rick's Clips & Cartoon Shorts Kit Compliant Caption Renderer
// - Bold rounded white sans-serif, heavy #181527 outline
// - 1-2 words (max 3) per chunk, hard phrase swap (zero distracting bounce)
// - Positioned in lower safe zone (~71% height, clears platform UI & character faces)
// - Frame 0 displays first word immediately; zero watermark

export class AnimatedCaption {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  render(t, {
    showCaptions = true,
    captionCue = null,
    flashIntensity = 0,
    dissolveAlpha = 0,
    strikeCount = 0,
    showStrikeBadge = false,
    safeGuide = false,
  }) {
    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;
    ctx.clearRect(0, 0, W, H);

    // Lightning flash screen wash (brief, non-blinding)
    if (flashIntensity > 0.04) {
      ctx.fillStyle = `rgba(224, 242, 254, ${flashIntensity * 0.34})`;
      ctx.fillRect(0, 0, W, H);
    }

    // Smooth 6-8f dark dissolve for era/location shifts (opaque #101322 guard -> ZERO white flash!)
    if (dissolveAlpha > 0.01) {
      ctx.fillStyle = `rgba(16, 19, 34, ${dissolveAlpha})`;
      ctx.fillRect(0, 0, W, H);
    }

    // Optional safe-margin overlay for Motion Critic proof inspection
    if (safeGuide) {
      ctx.save();
      ctx.strokeStyle = 'rgba(34, 197, 94, 0.55)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.strokeRect(W * 0.06, H * 0.09, W * 0.80, H * 0.71);
      ctx.restore();
    }

    // Verbatim lower-safe-zone captions (~71% frame height)
    if (!showCaptions || !captionCue) return;

    ctx.save();
    const cy = H * (captionCue.yOffset ?? 0.72);
    const fontSize = Math.round(W * 0.072);
    ctx.font = `900 ${fontSize}px "Arial Black", "Montserrat", "Helvetica Neue", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.miterLimit = 2;

    // Grounded drop shadow
    ctx.shadowColor = 'rgba(12, 10, 24, 0.82)';
    ctx.shadowBlur = Math.round(W * 0.014);
    ctx.shadowOffsetY = Math.round(W * 0.007);

    // Heavy dark ink stroke (#181527)
    ctx.strokeStyle = '#181527';
    ctx.lineWidth = Math.max(8, Math.round(W * 0.018));
    ctx.strokeText(captionCue.text, W * 0.5, cy, W * 0.84);

    // Crisp white (or yellow emphasis keyword per Otis reference)
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = captionCue.accent || '#ffffff';
    ctx.fillText(captionCue.text, W * 0.5, cy, W * 0.84);
    ctx.restore();
  }
}

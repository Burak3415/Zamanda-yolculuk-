window.Game = window.Game || {};

Game.Camera = {
  x: 640,
  y: 360,
  targetX: 640,
  targetY: 360,
  zoom: 1,
  targetZoom: 1,
  shakeTime: 0,
  shakeIntensity: 0,
  rotation: 0,
  targetRotation: 0,

  reset(x, y, zoom) {
    this.x = this.targetX = x !== undefined ? x : Game.Config.WIDTH / 2;
    this.y = this.targetY = y !== undefined ? y : Game.Config.HEIGHT / 2;
    this.zoom = this.targetZoom = zoom !== undefined ? zoom : 1;
    this.rotation = this.targetRotation = 0;
    this.shakeTime = 0;
    this.shakeIntensity = 0;
  },

  focus(x, y, zoom, rot) {
    this.targetX = x;
    this.targetY = y;
    if (zoom !== undefined) this.targetZoom = zoom;
    if (rot !== undefined) this.targetRotation = rot;
  },

  shake(intensity, duration) {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeTime = Math.max(this.shakeTime, duration || 0.25);
  },

  update(dt) {
    const smooth = 1 - Math.exp(-dt * 5.2);
    this.x += (this.targetX - this.x) * smooth;
    this.y += (this.targetY - this.y) * smooth;
    this.zoom += (this.targetZoom - this.zoom) * smooth;
    this.rotation += (this.targetRotation - this.rotation) * smooth;

    if (this.shakeTime > 0) {
      this.shakeTime -= dt;
      if (this.shakeTime <= 0) {
        this.shakeTime = 0;
        this.shakeIntensity = 0;
      }
    }
  },

  apply(ctx) {
    const w = Game.Config.WIDTH;
    const h = Game.Config.HEIGHT;
    ctx.save();
    let ox = 0;
    let oy = 0;
    if (this.shakeTime > 0) {
      ox = (Math.random() - 0.5) * 2 * this.shakeIntensity;
      oy = (Math.random() - 0.5) * 2 * this.shakeIntensity;
    }
    ctx.translate(w / 2 + ox, h / 2 + oy);
    ctx.rotate(this.rotation);
    ctx.scale(this.zoom, this.zoom);
    ctx.translate(-this.x, -this.y);
  },

  restore(ctx) {
    ctx.restore();
  },

  screenToWorld(sx, sy) {
    const w = Game.Config.WIDTH;
    const h = Game.Config.HEIGHT;
    return {
      x: (sx - w / 2) / this.zoom + this.x,
      y: (sy - h / 2) / this.zoom + this.y
    };
  }
};

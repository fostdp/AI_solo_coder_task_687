const Animation = {
  canvas: null,
  ctx: null,
  fanAngle: 0,
  crankAngle: 0,
  airflowParticles: [],

  init(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas.getContext('2d');
    this.initAirflowParticles();
  },

  initAirflowParticles() {
    this.airflowParticles = [];
    for (let i = 0; i < 40; i++) {
      this.airflowParticles.push({
        x: 200 + Math.random() * 50,
        y: 150 + Math.random() * 100,
        vx: 2 + Math.random() * 3,
        size: 1.5 + Math.random() * 3,
        alpha: 0.2 + Math.random() * 0.3,
        wobble: Math.random() * Math.PI * 2
      });
    }
  },

  clear() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    const skyGrad = ctx.createLinearGradient(0, 0, 0, this.canvas.height);
    skyGrad.addColorStop(0, '#c9e4f2');
    skyGrad.addColorStop(0.6, '#dceef6');
    skyGrad.addColorStop(1, '#e8dcc8');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    ctx.fillStyle = '#c4b494';
    ctx.fillRect(0, 420, this.canvas.width, 80);
    ctx.fillStyle = '#b3a585';
    ctx.fillRect(0, 420, this.canvas.width, 3);
  },

  _drawWoodRect(ctx, x, y, w, h, baseColor, grainColor) {
    ctx.fillStyle = baseColor;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 6);
    ctx.fill();
    ctx.strokeStyle = grainColor;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.save();
    ctx.globalAlpha = 0.15;
    ctx.strokeStyle = grainColor;
    ctx.lineWidth = 0.5;
    for (let gy = y + 8; gy < y + h - 4; gy += 6) {
      ctx.beginPath();
      ctx.moveTo(x + 4, gy);
      ctx.bezierCurveTo(
        x + w * 0.3, gy + Math.sin(gy * 0.3) * 2,
        x + w * 0.7, gy - Math.sin(gy * 0.2) * 2,
        x + w - 4, gy + Math.sin(gy * 0.4) * 1.5
      );
      ctx.stroke();
    }
    ctx.restore();
  },

  drawWinnowingFan(fanSpeed) {
    const ctx = this.ctx;

    this._drawWoodRect(ctx, 80, 100, 250, 300, '#8b4513', '#5d3a1a');

    ctx.fillStyle = '#6b4423';
    ctx.strokeStyle = '#4a2f15';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(80, 100);
    ctx.lineTo(110, 55);
    ctx.lineTo(300, 55);
    ctx.lineTo(330, 100);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.globalAlpha = 0.1;
    ctx.strokeStyle = '#3d2914';
    ctx.lineWidth = 0.5;
    for (let gy = 65; gy < 100; gy += 5) {
      ctx.beginPath();
      ctx.moveTo(90, gy);
      ctx.bezierCurveTo(160, gy + 1, 240, gy - 1, 320, gy);
      ctx.stroke();
    }
    ctx.restore();

    this._drawWoodRect(ctx, 135, 60, 140, 35, '#5d3a1a', '#3d2914');

    ctx.fillStyle = '#d4a574';
    ctx.strokeStyle = '#a67c52';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(140, 100);
    ctx.lineTo(260, 100);
    ctx.lineTo(245, 145);
    ctx.lineTo(155, 145);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#2a1f14';
    ctx.beginPath();
    ctx.arc(180, 220, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#4a3728';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#1a1410';
    ctx.beginPath();
    ctx.arc(180, 220, 48, 0, Math.PI * 2);
    ctx.fill();

    this.fanAngle += fanSpeed * 0.025;
    ctx.save();
    ctx.translate(180, 220);
    ctx.rotate(this.fanAngle);

    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 3);

      const bladeGrad = ctx.createLinearGradient(0, 0, 48, 0);
      bladeGrad.addColorStop(0, '#6b4423');
      bladeGrad.addColorStop(0.5, '#8b6543');
      bladeGrad.addColorStop(1, '#7b5433');

      ctx.fillStyle = bladeGrad;
      ctx.strokeStyle = '#4a2f15';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.lineTo(48, -2);
      ctx.quadraticCurveTo(50, 0, 48, 2);
      ctx.lineTo(0, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }

    ctx.fillStyle = '#d4a574';
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8b4513';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#6b4423';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    this.crankAngle += fanSpeed * 0.025;
    ctx.save();
    ctx.translate(95, 300);

    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(
      Math.cos(this.crankAngle) * 20,
      Math.sin(this.crankAngle) * 20
    );
    ctx.stroke();

    const handleX = Math.cos(this.crankAngle) * 20;
    const handleY = Math.sin(this.crankAngle) * 20;
    ctx.fillStyle = '#d4a574';
    ctx.beginPath();
    ctx.arc(handleX, handleY, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8b4513';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.restore();

    this._drawWoodRect(ctx, 280, 155, 55, 130, '#6b4423', '#4a2f15');

    ctx.fillStyle = '#a67c52';
    ctx.strokeStyle = '#8b6543';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(335, 175);
    ctx.quadraticCurveTo(420, 155, 510, 165);
    ctx.lineTo(510, 255);
    ctx.quadraticCurveTo(420, 275, 335, 275);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.globalAlpha = 0.08;
    ctx.strokeStyle = '#5d3a1a';
    ctx.lineWidth = 0.5;
    for (let gy = 175; gy < 275; gy += 6) {
      ctx.beginPath();
      ctx.moveTo(335, gy);
      ctx.bezierCurveTo(380, gy + 1, 440, gy - 1, 510, gy);
      ctx.stroke();
    }
    ctx.restore();

    ctx.fillStyle = '#7a5c3a';
    ctx.fillRect(510, 168, 4, 85);

    this._drawCollectBins(ctx);

    this._drawWoodRect(ctx, 100, 395, 40, 65, '#7a5c3a', '#5d3a1a');
    this._drawWoodRect(ctx, 270, 395, 40, 65, '#7a5c3a', '#5d3a1a');

    ctx.fillStyle = '#8b4513';
    ctx.font = 'bold 13px Microsoft YaHei';
    ctx.fillText('古代木风扇车', 140, 97);
  },

  _drawCollectBins(ctx) {
    this._drawWoodRect(ctx, 500, 360, 130, 45, '#c9a96e', '#8b6914');

    ctx.fillStyle = '#5d3a1a';
    ctx.font = '11px Microsoft YaHei';
    ctx.textAlign = 'center';
    ctx.fillText('洁净谷粒', 565, 387);
    ctx.textAlign = 'left';

    this._drawWoodRect(ctx, 750, 360, 130, 45, '#c9a96e', '#8b6914');

    ctx.fillStyle = '#5d3a1a';
    ctx.font = '11px Microsoft YaHei';
    ctx.textAlign = 'center';
    ctx.fillText('糠皮', 815, 387);
    ctx.textAlign = 'left';
  },

  drawAirflow(fanSpeed) {
    const ctx = this.ctx;

    if (fanSpeed <= 0) return;

    const gradient = ctx.createLinearGradient(230, 200, 800, 200);
    const baseAlpha = Math.min(0.35, fanSpeed * 0.004);
    gradient.addColorStop(0, `rgba(100, 149, 237, ${baseAlpha})`);
    gradient.addColorStop(0.5, `rgba(100, 149, 237, ${baseAlpha * 0.5})`);
    gradient.addColorStop(1, 'rgba(100, 149, 237, 0)');

    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(230, 150);
    ctx.quadraticCurveTo(400, 170, 860, 155);
    ctx.lineTo(860, 290);
    ctx.quadraticCurveTo(400, 280, 230, 280);
    ctx.closePath();
    ctx.fill();

    this.airflowParticles.forEach(p => {
      p.x += p.vx * (fanSpeed / 25);
      p.wobble += 0.08;
      const wobbleY = Math.sin(p.wobble) * 3;

      if (p.x > 860) {
        p.x = 200 + Math.random() * 50;
        p.y = 150 + Math.random() * 100;
      }

      ctx.fillStyle = `rgba(100, 149, 237, ${p.alpha})`;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + wobbleY, p.size * 2, p.size, 0, 0, Math.PI * 2);
      ctx.fill();
    });
  },

  drawGrain(particle) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(particle.x, particle.y);
    ctx.rotate(particle.rotation);

    const grad = ctx.createRadialGradient(-1, -1, 0, 0, 0, particle.radius);
    grad.addColorStop(0, '#e8c88a');
    grad.addColorStop(0.6, '#d4a574');
    grad.addColorStop(1, '#b8895a');
    ctx.fillStyle = grad;
    ctx.strokeStyle = '#8b6914';
    ctx.lineWidth = 0.8;

    ctx.beginPath();
    ctx.ellipse(0, 0, particle.radius, particle.radius * 0.65, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#a67c52';
    ctx.beginPath();
    ctx.ellipse(0, -particle.radius * 0.15, particle.radius * 0.25, particle.radius * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  },

  drawChaff(particle) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(particle.x, particle.y);
    ctx.rotate(particle.rotation);

    ctx.fillStyle = 'rgba(245, 222, 179, 0.75)';
    ctx.strokeStyle = '#c8a96e';
    ctx.lineWidth = 0.8;

    ctx.beginPath();
    ctx.moveTo(-particle.radius, 0);
    ctx.quadraticCurveTo(-particle.radius * 0.3, -particle.radius * 0.7, 0, -particle.radius * 0.5);
    ctx.quadraticCurveTo(particle.radius * 0.3, -particle.radius * 0.7, particle.radius, 0);
    ctx.quadraticCurveTo(particle.radius * 0.3, particle.radius * 0.7, 0, particle.radius * 0.5);
    ctx.quadraticCurveTo(-particle.radius * 0.3, particle.radius * 0.7, -particle.radius, 0);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(200, 169, 110, 0.5)';
    ctx.lineWidth = 0.4;
    ctx.beginPath();
    ctx.moveTo(-particle.radius * 0.7, 0);
    ctx.lineTo(particle.radius * 0.7, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -particle.radius * 0.4);
    ctx.lineTo(0, particle.radius * 0.4);
    ctx.stroke();

    ctx.restore();
  },

  drawParticles(particles) {
    particles.forEach(p => {
      if (!p.active) return;
      if (p.type === 'grain') this.drawGrain(p);
      else this.drawChaff(p);
    });
  },

  drawCollectZones() {
    const ctx = this.ctx;

    ctx.strokeStyle = 'rgba(76, 175, 80, 0.6)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.strokeRect(500, 350, 130, 60);
    ctx.fillStyle = 'rgba(76, 175, 80, 0.08)';
    ctx.fillRect(500, 350, 130, 60);

    ctx.strokeStyle = 'rgba(244, 67, 54, 0.6)';
    ctx.strokeRect(750, 350, 130, 60);
    ctx.fillStyle = 'rgba(244, 67, 54, 0.08)';
    ctx.fillRect(750, 350, 130, 60);

    ctx.setLineDash([]);
    ctx.font = '11px Microsoft YaHei';
    ctx.fillStyle = '#4caf50';
    ctx.fillText('✓ 谷粒收集', 520, 345);
    ctx.fillStyle = '#f44336';
    ctx.fillText('✗ 谷粒损失', 770, 345);
  },

  drawFeedZone() {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(139, 69, 19, 0.2)';
    ctx.beginPath();
    ctx.moveTo(175, 140);
    ctx.lineTo(225, 140);
    ctx.lineTo(230, 180);
    ctx.lineTo(170, 180);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#8b4513';
    ctx.font = '11px Microsoft YaHei';
    ctx.fillText('进料口', 183, 133);
  },

  render(particles, fanSpeed) {
    this.clear();
    this.drawAirflow(fanSpeed);
    this.drawWinnowingFan(fanSpeed);
    this.drawFeedZone();
    this.drawCollectZones();
    this.drawParticles(particles);
  },

  getFrameData() {
    return this.canvas.toDataURL('image/jpeg', 0.6);
  }
};

class RateChart {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas.getContext('2d');
    this.currentFanSpeed = 50;
    this.currentFeedRate = 5;
    this.padding = { top: 35, right: 20, bottom: 45, left: 55 };
    this.animFrame = null;
  }

  update(fanSpeed, feedRate) {
    this.currentFanSpeed = fanSpeed;
    this.currentFeedRate = feedRate;
    this.draw();
  }

  draw() {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const p = this.padding;

    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = '#faf6f0';
    ctx.fillRect(0, 0, w, h);

    const chartW = w - p.left - p.right;
    const chartH = h - p.top - p.bottom;

    this._drawGrid(ctx, p, chartW, chartH);
    this._drawAxes(ctx, p, chartW, chartH);

    const metrics = winnowingFan.metrics;
    const winnowingData = [];
    const lossData = [];

    for (let rpm = 0; rpm <= 100; rpm += 2) {
      const peak = rpm * 0.12;
      winnowingData.push({ rpm, value: metrics.computeTheoreticalWinnowingRate(peak) });
      lossData.push({ rpm, value: metrics.computeTheoreticalLossRate(peak) });
    }

    this._drawCurve(ctx, winnowingData, p, chartW, chartH, '#4caf50', '清选率');
    this._drawCurve(ctx, lossData, p, chartW, chartH, '#f44336', '损失率');

    this._drawCurrentMarker(ctx, p, chartW, chartH);
    this._drawLegend(ctx, w);
    this._drawTitle(ctx, w);
  }

  _drawGrid(ctx, p, cw, ch) {
    ctx.strokeStyle = 'rgba(139, 69, 19, 0.1)';
    ctx.lineWidth = 1;

    for (let i = 0; i <= 5; i++) {
      const y = p.top + (ch * i / 5);
      ctx.beginPath();
      ctx.moveTo(p.left, y);
      ctx.lineTo(p.left + cw, y);
      ctx.stroke();
    }

    for (let i = 0; i <= 5; i++) {
      const x = p.left + (cw * i / 5);
      ctx.beginPath();
      ctx.moveTo(x, p.top);
      ctx.lineTo(x, p.top + ch);
      ctx.stroke();
    }
  }

  _drawAxes(ctx, p, cw, ch) {
    ctx.strokeStyle = '#5d3a1a';
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.moveTo(p.left, p.top);
    ctx.lineTo(p.left, p.top + ch);
    ctx.lineTo(p.left + cw, p.top + ch);
    ctx.stroke();

    ctx.fillStyle = '#5d3a1a';
    ctx.font = '11px Microsoft YaHei';
    ctx.textAlign = 'right';

    for (let i = 0; i <= 5; i++) {
      const val = 100 - i * 20;
      const y = p.top + (ch * i / 5);
      ctx.fillText(val + '%', p.left - 8, y + 4);
    }

    ctx.textAlign = 'center';
    for (let i = 0; i <= 5; i++) {
      const rpm = i * 20;
      const x = p.left + (cw * i / 5);
      ctx.fillText(rpm, x, p.top + ch + 18);
    }

    ctx.font = '12px Microsoft YaHei';
    ctx.fillText('风扇转速 (RPM)', p.left + cw / 2, p.top + ch + 38);

    ctx.save();
    ctx.translate(15, p.top + ch / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('百分比 (%)', 0, 0);
    ctx.restore();
  }

  _drawCurve(ctx, data, p, cw, ch, color, label) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();

    data.forEach((d, i) => {
      const x = p.left + (d.rpm / 100) * cw;
      const y = p.top + ch - (d.value / 100) * ch;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });

    ctx.stroke();

    ctx.fillStyle = color.replace(')', ', 0.08)').replace('rgb', 'rgba');
    ctx.lineTo(p.left + cw, p.top + ch);
    ctx.lineTo(p.left, p.top + ch);
    ctx.closePath();
    ctx.fill();
  }

  _drawCurrentMarker(ctx, p, cw, ch) {
    const rpm = this.currentFanSpeed;
    const peak = rpm * 0.12;
    const metrics = winnowingFan.metrics;
    const wRate = metrics.computeTheoreticalWinnowingRate(peak);
    const lRate = metrics.computeTheoreticalLossRate(peak);

    const x = p.left + (rpm / 100) * cw;

    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(139, 69, 19, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, p.top);
    ctx.lineTo(x, p.top + ch);
    ctx.stroke();
    ctx.setLineDash([]);

    this._drawMarkerDot(ctx, x, p.top + ch - (wRate / 100) * ch, '#4caf50', wRate.toFixed(1) + '%');
    this._drawMarkerDot(ctx, x, p.top + ch - (lRate / 100) * ch, '#f44336', lRate.toFixed(1) + '%');
  }

  _drawMarkerDot(ctx, x, y, color, label) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.font = 'bold 11px Microsoft YaHei';
    ctx.textAlign = 'left';
    ctx.fillText(label, x + 8, y + 4);
  }

  _drawLegend(ctx, w) {
    const x = w - 160;
    const y = 12;

    ctx.fillStyle = '#4caf50';
    ctx.fillRect(x, y, 14, 14);
    ctx.fillStyle = '#5d3a1a';
    ctx.font = '12px Microsoft YaHei';
    ctx.textAlign = 'left';
    ctx.fillText('清选率', x + 18, y + 12);

    ctx.fillStyle = '#f44336';
    ctx.fillRect(x + 75, y, 14, 14);
    ctx.fillStyle = '#5d3a1a';
    ctx.fillText('损失率', x + 93, y + 12);
  }

  _drawTitle(ctx, w) {
    ctx.fillStyle = '#5d3a1a';
    ctx.font = 'bold 13px Microsoft YaHei';
    ctx.textAlign = 'center';
    ctx.fillText('🌬️ 风速-清选率/损失率关系曲线', w / 2, 22);
  }
}

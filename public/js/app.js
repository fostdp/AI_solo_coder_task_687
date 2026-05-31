const App = {
  particles: [],
  fanSpeed: 50,
  feedRate: 5,
  isRunning: false,
  animationId: null,
  operationId: null,
  snapshotInterval: null,
  model: winnowingFan,

  stats: {
    totalGrains: 0,
    totalChaff: 0,
    cleanGrains: 0,
    lostGrains: 0,
    chaffRemoved: 0,
    chaffInGrains: 0,
    activeParticles: 0,
    blockageFactor: 1.0,
    peakWindSpeed: 0,
    effectiveWindSpeed: 0,
    theoreticalWinnowingRate: 0,
    theoreticalLossRate: 0,
    optimalFanSpeed: 55
  },

  init() {
    Animation.init('simulationCanvas');
    this.rateChart = new RateChart('rateChartCanvas');
    this.rateChart.update(this.fanSpeed, this.feedRate);
    this.bindEvents();
    this.render();
    this.loadTools();
    console.log('🏺 古代木风扇车模拟器已初始化 (WinnowingFanModel)');
  },

  bindEvents() {
    document.getElementById('fanSpeed').addEventListener('input', (e) => {
      this.fanSpeed = parseInt(e.target.value);
      document.getElementById('fanSpeedValue').textContent = this.fanSpeed;
      this.updateWindRates();
      this.rateChart.update(this.fanSpeed, this.feedRate);
    });

    document.getElementById('feedRate').addEventListener('input', (e) => {
      this.feedRate = parseInt(e.target.value);
      document.getElementById('feedRateValue').textContent = this.feedRate;
      this.updateWindRates();
      this.rateChart.update(this.fanSpeed, this.feedRate);
    });

    document.getElementById('startBtn').addEventListener('click', () => this.start());
    document.getElementById('pauseBtn').addEventListener('click', () => this.pause());
    document.getElementById('resetBtn').addEventListener('click', () => this.reset());
    document.getElementById('saveBtn').addEventListener('click', () => this.saveOperation());
    document.getElementById('loadHistoryBtn').addEventListener('click', () => this.loadHistory());
  },

  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.animate();
    this.startSnapshotTimer();
    console.log('▶ 模拟开始');
  },

  pause() {
    this.isRunning = false;
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
    }
    this.stopSnapshotTimer();
    console.log('⏸ 模拟暂停');
  },

  reset() {
    this.pause();
    this.particles = [];
    this.stats = {
      totalGrains: 0,
      totalChaff: 0,
      cleanGrains: 0,
      lostGrains: 0,
      chaffRemoved: 0,
      chaffInGrains: 0,
      activeParticles: 0,
      blockageFactor: 1.0,
      peakWindSpeed: 0,
      effectiveWindSpeed: 0,
      theoreticalWinnowingRate: 0,
      theoreticalLossRate: 0,
      optimalFanSpeed: 55
    };
    this.operationId = null;
    this.updateWindRates();
    this.updateStatsDisplay();
    this.render();
    console.log('🔄 模拟已重置');
  },

  updateWindRates() {
    const rates = this.model.getWindSpeedRates(
      this.fanSpeed,
      this.feedRate,
      this.stats.activeParticles
    );
    this.stats.peakWindSpeed = rates.peakWindSpeed;
    this.stats.effectiveWindSpeed = rates.effectiveWindSpeed;
    this.stats.theoreticalWinnowingRate = rates.theoreticalWinnowingRate;
    this.stats.theoreticalLossRate = rates.theoreticalLossRate;
    this.stats.blockageFactor = rates.blockageFactor;
    this.stats.optimalFanSpeed = rates.optimalFanSpeed;
  },

  feedParticles() {
    this.model.feedParticles(this.particles, this.feedRate, this.stats);
  },

  updateParticles() {
    const particleCount = this.particles.length;
    this.stats.activeParticles = particleCount;

    this.updateWindRates();

    this.particles.forEach(p => {
      if (!p.active) return;
      this.model.updateParticle(p, this.fanSpeed, particleCount);

      if (p.x > 500 && p.x < 620 && p.y > 350 && p.y < 410) {
        if (p.type === 'grain' && !p.collected) {
          p.collected = true;
          p.active = false;
          this.stats.cleanGrains++;
        } else if (p.type === 'chaff' && !p.removed) {
          p.removed = true;
          p.active = false;
          this.stats.chaffInGrains++;
        }
      }

      if (p.x > 750 && p.x < 870 && p.y > 350 && p.y < 410) {
        if (p.type === 'grain' && !p.lost) {
          p.lost = true;
          p.active = false;
          this.stats.lostGrains++;
        } else if (p.type === 'chaff' && !p.removed) {
          p.removed = true;
          p.active = false;
          this.stats.chaffRemoved++;
        }
      }

      if (p.x < 0 || p.x > 900 || p.y > 500) {
        if (p.type === 'grain' && !p.collected && !p.lost) {
          p.lost = true;
          this.stats.lostGrains++;
        } else if (p.type === 'chaff' && !p.removed) {
          p.removed = true;
          this.stats.chaffRemoved++;
        }
        p.active = false;
      }
    });

    this.particles = this.particles.filter(p => p.active);
  },

  updateStatsDisplay() {
    const efficiency = this.model.computeEfficiency(this.stats);
    const lossRate = this.model.computeLossRate(this.stats);
    const purity = (this.stats.cleanGrains + this.stats.chaffInGrains) > 0
      ? (this.stats.cleanGrains / (this.stats.cleanGrains + this.stats.chaffInGrains)) * 100
      : 100;
    const blockagePercent = ((1 - this.stats.blockageFactor) * 100).toFixed(0);

    document.getElementById('efficiency').textContent = efficiency.toFixed(1) + '%';
    document.getElementById('lossRate').textContent = lossRate.toFixed(1) + '%';
    document.getElementById('totalGrains').textContent = this.stats.totalGrains;
    document.getElementById('cleanGrains').textContent = this.stats.cleanGrains;
    document.getElementById('lostGrains').textContent = this.stats.lostGrains;

    if (document.getElementById('chaffRemoved')) {
      document.getElementById('chaffRemoved').textContent = this.stats.chaffRemoved;
    }

    if (document.getElementById('purity')) {
      document.getElementById('purity').textContent = purity.toFixed(1) + '%';
    }
    if (document.getElementById('blockage')) {
      const el = document.getElementById('blockage');
      el.textContent = blockagePercent + '%';
      el.style.color = blockagePercent > 40 ? '#f44336' : blockagePercent > 20 ? '#ff9800' : '#4caf50';
    }
    if (document.getElementById('chaffInGrains')) {
      document.getElementById('chaffInGrains').textContent = this.stats.chaffInGrains;
    }
    if (document.getElementById('activeParticles')) {
      document.getElementById('activeParticles').textContent = this.stats.activeParticles;
    }
    if (document.getElementById('theoreticalWinnowingRate')) {
      const el = document.getElementById('theoreticalWinnowingRate');
      el.textContent = this.stats.theoreticalWinnowingRate.toFixed(1) + '%';
      el.style.color = this.stats.theoreticalWinnowingRate < 50 ? '#f44336'
        : this.stats.theoreticalWinnowingRate < 75 ? '#ff9800' : '#4caf50';
    }
    if (document.getElementById('theoreticalLossRate')) {
      const el = document.getElementById('theoreticalLossRate');
      el.textContent = this.stats.theoreticalLossRate.toFixed(1) + '%';
      el.style.color = this.stats.theoreticalLossRate > 10 ? '#f44336'
        : this.stats.theoreticalLossRate > 3 ? '#ff9800' : '#4caf50';
    }
    if (document.getElementById('effectiveWindSpeed')) {
      document.getElementById('effectiveWindSpeed').textContent = this.stats.effectiveWindSpeed.toFixed(1) + ' m/s';
    }
    if (document.getElementById('optimalFanSpeed')) {
      document.getElementById('optimalFanSpeed').textContent = this.stats.optimalFanSpeed + ' RPM';
    }
  },

  render() {
    Animation.render(this.particles, this.fanSpeed);
  },

  animate() {
    if (!this.isRunning) return;
    this.feedParticles();
    this.updateParticles();
    this.updateStatsDisplay();
    this.render();
    this.animationId = requestAnimationFrame(() => this.animate());
  },

  startSnapshotTimer() {
    this.snapshotInterval = setInterval(() => {
      if (this.isRunning && this.operationId) {
        this.saveSnapshot();
      }
    }, 5000);
  },

  stopSnapshotTimer() {
    if (this.snapshotInterval) {
      clearInterval(this.snapshotInterval);
      this.snapshotInterval = null;
    }
  },

  _buildPayload() {
    const efficiency = this.model.computeEfficiency(this.stats);
    const lossRate = this.model.computeLossRate(this.stats);
    const purity = (this.stats.cleanGrains + this.stats.chaffInGrains) > 0
      ? (this.stats.cleanGrains / (this.stats.cleanGrains + this.stats.chaffInGrains)) * 100
      : 100;

    return {
      fan_speed: this.fanSpeed,
      feed_rate: this.feedRate,
      efficiency: efficiency,
      loss_rate: lossRate,
      total_grains: this.stats.totalGrains,
      total_chaff: this.stats.totalChaff,
      clean_grains: this.stats.cleanGrains,
      lost_grains: this.stats.lostGrains,
      chaff_removed: this.stats.chaffRemoved,
      chaff_in_grains: this.stats.chaffInGrains,
      purity: purity,
      blockage_level: this.stats.blockageFactor,
      peak_wind_speed: this.stats.peakWindSpeed,
      effective_wind_speed: this.stats.effectiveWindSpeed,
      winnowing_rate: this.stats.theoreticalWinnowingRate,
      theoretical_loss_rate: this.stats.theoreticalLossRate,
      optimal_fan_speed: this.stats.optimalFanSpeed,
      active_particles: this.stats.activeParticles
    };
  },

  async saveOperation() {
    const data = this._buildPayload();

    try {
      const response = await fetch('/api/operations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });

      const result = await response.json();
      if (result.success) {
        this.operationId = result.id;
        alert(`💾 记录已保存！ID: ${result.id}`);
        this.saveSnapshot();
        this.loadHistory();
      }
    } catch (err) {
      console.error('保存失败:', err);
      alert('保存失败，请检查服务器连接');
    }
  },

  async saveSnapshot() {
    if (!this.operationId) return;

    const data = {
      ...this._buildPayload(),
      operation_id: this.operationId,
      frame_data: Animation.getFrameData()
    };

    try {
      await fetch('/api/snapshots', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
    } catch (err) {
      console.error('快照保存失败:', err);
    }
  },

  async loadHistory() {
    try {
      const response = await fetch('/api/operations?limit=20');
      const operations = await response.json();
      this.renderHistory(operations);
    } catch (err) {
      console.error('加载历史失败:', err);
      document.getElementById('historyList').innerHTML = '<p class="empty-hint">加载失败</p>';
    }
  },

  renderHistory(operations) {
    const container = document.getElementById('historyList');

    if (operations.length === 0) {
      container.innerHTML = '<p class="empty-hint">暂无记录</p>';
      return;
    }

    container.innerHTML = operations.map(op => {
      const actualLossRate = op.lost_grains > 0 && op.total_grains > 0
        ? ((op.lost_grains / op.total_grains) * 100).toFixed(1)
        : (op.loss_rate?.toFixed(1) || '0.0');
      return `
      <div class="history-item">
        <div class="history-item-header">
          <span class="history-item-title">记录 #${op.id}</span>
          <button class="btn btn-delete" onclick="App.deleteOperation(${op.id})">删除</button>
        </div>
        <div class="history-item-stats">
          <span>风扇: ${op.fan_speed} RPM</span>
          <span>进料: ${op.feed_rate} 粒/帧</span>
          <span style="color: #4caf50;">效率: ${op.efficiency?.toFixed(1) || 0}%</span>
          <span style="color: #f44336;">损失: ${actualLossRate}%</span>
          <span>清选率: ${op.winnowing_rate?.toFixed(1) || '-'}%</span>
          <span>理论损失: ${op.theoretical_loss_rate?.toFixed(1) || '-'}%</span>
          <span>有效风速: ${op.effective_wind_speed?.toFixed(1) || '-'} m/s</span>
          <span>最优转速: ${op.optimal_fan_speed || '-'} RPM</span>
        </div>
        <div style="font-size: 0.75rem; color: #999; margin-top: 5px;">
          ${new Date(op.timestamp).toLocaleString('zh-CN')}
        </div>
        <div class="history-item-actions">
          <button class="btn btn-info" style="padding: 4px 8px; font-size: 0.8rem;" onclick="App.loadSnapshots(${op.id})">查看快照</button>
        </div>
        <div id="snapshots-${op.id}" style="margin-top: 8px; display: none;"></div>
      </div>
    `}).join('');
  },

  async loadSnapshots(operationId) {
    const container = document.getElementById(`snapshots-${operationId}`);

    if (container.style.display === 'block') {
      container.style.display = 'none';
      return;
    }

    try {
      const response = await fetch(`/api/snapshots/${operationId}`);
      const snapshots = await response.json();

      if (snapshots.length === 0) {
        container.innerHTML = '<p style="font-size: 0.8rem; color: #999;">暂无快照</p>';
      } else {
        container.innerHTML = snapshots.map(s => {
          const actualLossRate = s.lost_grains > 0 && s.total_grains > 0
            ? ((s.lost_grains / s.total_grains) * 100).toFixed(1)
            : '0.0';
          return `
          <div style="margin-bottom: 12px; padding: 10px; background: #fff; border-radius: 6px; border: 1px solid #e8d5b7;">
            <img src="${s.frame_data}" style="width: 100%; border-radius: 4px; margin-bottom: 8px;" />
            <div style="font-size: 0.75rem; color: #666; margin-bottom: 6px;">
              <strong>${new Date(s.timestamp).toLocaleTimeString('zh-CN')}</strong>
            </div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 4px; font-size: 0.72rem;">
              <span style="color: #8b4513;">风扇: ${s.fan_speed} RPM</span>
              <span style="color: #8b4513;">进料: ${s.feed_rate} 粒/帧</span>
              <span style="color: #4caf50;">效率: ${s.efficiency?.toFixed(1) || 0}%</span>
              <span style="color: #f44336;">实际损失: ${actualLossRate}%</span>
              <span style="color: #2196f3;">清选率: ${s.winnowing_rate?.toFixed(1) || '-'}%</span>
              <span style="color: #ff5722;">理论损失: ${s.theoretical_loss_rate?.toFixed(1) || '-'}%</span>
              <span>有效风速: ${s.effective_wind_speed?.toFixed(1) || '-'} m/s</span>
              <span>堵塞: ${(((1 - (s.blockage_level || 1)) * 100).toFixed(0))}%</span>
              <span>总谷粒: ${s.total_grains || 0}</span>
              <span>洁净: ${s.clean_grains || 0}</span>
              <span>损失: ${s.lost_grains || 0}</span>
              <span>糠皮混入: ${s.chaff_in_grains || 0}</span>
              <span>去糠: ${s.chaff_removed || 0}</span>
              <span>活跃: ${s.active_particles || 0}</span>
            </div>
          </div>
        `}).join('');
      }

      container.style.display = 'block';
    } catch (err) {
      console.error('加载快照失败:', err);
    }
  },

  async deleteOperation(id) {
    if (!confirm(`确定要删除记录 #${id} 吗？`)) return;

    try {
      await fetch(`/api/operations/${id}`, { method: 'DELETE' });
      this.loadHistory();
    } catch (err) {
      console.error('删除失败:', err);
    }
  },

  async loadTools() {
    try {
      const response = await fetch('/api/tools?category=清选');
      const tools = await response.json();
      this.renderTools(tools);
    } catch (err) {
      console.error('加载农具失败:', err);
    }
  },

  renderTools(tools) {
    const container = document.getElementById('toolsList');
    if (!container) return;

    if (tools.length === 0) {
      container.innerHTML = '<p class="empty-hint">暂无数据</p>';
      return;
    }

    container.innerHTML = tools.map(t => `
      <div class="tool-item">
        <div class="tool-header">
          <span class="tool-name">${t.name}</span>
          <span class="tool-era">${t.era}</span>
        </div>
        <p class="tool-desc">${t.description || ''}</p>
        <div class="tool-stats">
          <span>效率: ${t.efficiency_range || '-'}</span>
          <span>风速: ${t.wind_speed_range || '-'}</span>
          <span>谷物: ${t.grain_types || '-'}</span>
        </div>
        <div class="tool-ref">文献: ${t.reference || '-'}</div>
      </div>
    `).join('');
  },

  async loadAnalysis() {
    try {
      const response = await fetch('/api/analysis/efficiency');
      const data = await response.json();
      this.renderAnalysis(data);
    } catch (err) {
      console.error('加载分析失败:', err);
    }
  },

  renderAnalysis(data) {
    const container = document.getElementById('analysisContent');
    if (!container) return;

    const o = data.overall || {};
    container.innerHTML = `
      <div class="analysis-overview">
        <div class="analysis-metric">
          <div class="analysis-label">总运行次数</div>
          <div class="analysis-value">${o.total_runs || 0}</div>
        </div>
        <div class="analysis-metric">
          <div class="analysis-label">平均效率</div>
          <div class="analysis-value">${(o.overall_efficiency || 0).toFixed(1)}%</div>
        </div>
        <div class="analysis-metric">
          <div class="analysis-label">平均损失</div>
          <div class="analysis-value">${(o.overall_loss || 0).toFixed(1)}%</div>
        </div>
        <div class="analysis-metric">
          <div class="analysis-label">最佳效率</div>
          <div class="analysis-value">${(o.best_efficiency || 0).toFixed(1)}%</div>
        </div>
        <div class="analysis-metric">
          <div class="analysis-label">成功率</div>
          <div class="analysis-value">${(o.success_rate || 0).toFixed(0)}%</div>
        </div>
      </div>
      <div class="analysis-table-wrap">
        <h4>转速分组分析</h4>
        <table class="analysis-table">
          <tr><th>转速段</th><th>次数</th><th>平均效率</th><th>清选率</th><th>损失率</th></tr>
          ${(data.byFanSpeed || []).map(r => `
            <tr>
              <td>${r.speed_bucket} RPM</td>
              <td>${r.count}</td>
              <td>${(r.avg_efficiency || 0).toFixed(1)}%</td>
              <td>${(r.avg_winnowing_rate || 0).toFixed(1)}%</td>
              <td>${(r.avg_loss_rate || 0).toFixed(1)}%</td>
            </tr>
          `).join('')}
        </table>
      </div>
    `;
  }
};

document.addEventListener('DOMContentLoaded', () => {
  App.init();
});

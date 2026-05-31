class WinnowingFanModel {
  constructor() {
    this.aerodynamics = new AerodynamicsModule(this);
    this.settling = new ParticleSettlingModule(this);
    this.materialFlow = new MaterialFlowModule(this);
    this.metrics = new WinnowingMetricsModule(this);
  }

  createGrain(x, y) {
    return {
      type: 'grain',
      x, y,
      vx: (Math.random() - 0.5) * 0.5,
      vy: Math.random() * 0.5,
      radius: this.settling.GRAIN_RADIUS,
      mass: this.settling.GRAIN_MASS,
      rotation: Math.random() * Math.PI * 2,
      active: true,
      collected: false,
      lost: false
    };
  }

  createChaff(x, y) {
    return {
      type: 'chaff',
      x, y,
      vx: (Math.random() - 0.5) * 0.3,
      vy: Math.random() * 0.3,
      radius: this.settling.CHAFF_RADIUS,
      mass: this.settling.CHAFF_MASS,
      rotation: Math.random() * Math.PI * 2,
      active: true,
      removed: false
    };
  }

  feedParticles(particles, feedRate, stats) {
    return this.materialFlow.feed(particles, feedRate, this, stats);
  }

  updateParticle(particle, fanSpeed, particleCount) {
    const effectiveWind = this.aerodynamics.getEffectiveVelocity(
      fanSpeed,
      particle.x - 280,
      particle.y - 200,
      particleCount
    );

    if (particle.type === 'grain') {
      this.settling.updateGrain(particle, effectiveWind);
    } else {
      this.settling.updateChaff(particle, effectiveWind);
    }
  }

  getWindSpeedRates(fanSpeed, feedRate, particleCount) {
    return this.metrics.computeRates(fanSpeed, feedRate, particleCount);
  }

  computeEfficiency(stats) {
    return this.metrics.computeEfficiency(stats);
  }

  computeLossRate(stats) {
    return this.metrics.computeLossRate(stats);
  }
}

class AerodynamicsModule {
  constructor(model) {
    this.model = model;
    this.AIR_DENSITY = 1.225;
    this.FAN_VELOCITY_FACTOR = 0.12;
    this.WIND_DECAY_RANGE = 600;
    this.FAN_CENTER_X = 280;
    this.FAN_CENTER_Y = 200;
  }

  getBaseVelocity(fanSpeed) {
    return fanSpeed * this.FAN_VELOCITY_FACTOR;
  }

  getVelocityAt(fanSpeed, dx, dy) {
    const distance = Math.sqrt(dx * dx + dy * dy);
    const maxVelocity = this.getBaseVelocity(fanSpeed);
    const decayFactor = Math.max(0, 1 - distance / this.WIND_DECAY_RANGE);
    return maxVelocity * decayFactor;
  }

  getEffectiveVelocity(fanSpeed, dx, dy, particleCount) {
    const baseVelocity = this.getVelocityAt(fanSpeed, dx, dy);
    const blockageFactor = this.model.materialFlow.getBlockageFactor(particleCount);
    return baseVelocity * blockageFactor;
  }

  computeDragForce(velocity, radius, dragCoeff) {
    const area = Math.PI * radius * radius;
    return 0.5 * this.AIR_DENSITY * velocity * velocity * dragCoeff * area;
  }

  getPeakVelocity(fanSpeed) {
    return this.getBaseVelocity(fanSpeed);
  }
}

class ParticleSettlingModule {
  constructor(model) {
    this.model = model;
    this.GRAVITY = 0.15;
    this.GRAIN_MASS = 0.05;
    this.CHAFF_MASS = 0.008;
    this.GRAIN_DRAG_COEFF = 0.47;
    this.CHAFF_DRAG_COEFF = 1.2;
    this.GRAIN_RADIUS = 4;
    this.CHAFF_RADIUS = 6;
    this.TERMINAL_VELOCITY_GRAIN = 3.5;
    this.TERMINAL_VELOCITY_CHAFF = 0.8;
    this.CHAFF_SUSPENSION_VELOCITY = 2.5;
    this.GRAIN_LOSS_VELOCITY = 7.0;
    this.SEPARATION_EFFICIENCY_FACTOR = 0.8;
  }

  getSeparationProbability(airVelocity, particleType) {
    if (particleType === 'chaff') {
      const ratio = Math.min(1.0, airVelocity / this.CHAFF_SUSPENSION_VELOCITY);
      return Math.pow(ratio, 1.5) * this.SEPARATION_EFFICIENCY_FACTOR;
    } else {
      const excess = Math.max(0, (airVelocity - this.GRAIN_LOSS_VELOCITY) / this.GRAIN_LOSS_VELOCITY);
      return Math.min(0.5, excess * 0.8);
    }
  }

  applyDrag(particle, effectiveWind, dragCoeff, mass, radius) {
    const aero = this.model.aerodynamics;
    const relVx = effectiveWind - particle.vx;
    const relVy = -particle.vy;
    const relSpeed = Math.sqrt(relVx * relVx + relVy * relVy);

    const drag = aero.computeDragForce(relSpeed, radius, dragCoeff);
    const dragAx = (drag / mass) * (relVx / (relSpeed || 1));
    const dragAy = (drag / mass) * (relVy / (relSpeed || 1));

    particle.vx += dragAx * 0.01;
    return dragAy * 0.01;
  }

  updateGrain(particle, effectiveWind) {
    const dragAy = this.applyDrag(
      particle, effectiveWind,
      this.GRAIN_DRAG_COEFF, this.GRAIN_MASS, this.GRAIN_RADIUS
    );

    particle.vy += this.GRAVITY + dragAy;

    const speed = Math.sqrt(particle.vx * particle.vx + particle.vy * particle.vy);
    if (speed > this.TERMINAL_VELOCITY_GRAIN) {
      particle.vx = (particle.vx / speed) * this.TERMINAL_VELOCITY_GRAIN;
      particle.vy = (particle.vy / speed) * this.TERMINAL_VELOCITY_GRAIN;
    }

    particle.x += particle.vx;
    particle.y += particle.vy;
    particle.rotation += particle.vx * 0.02;
  }

  updateChaff(particle, effectiveWind) {
    const sepProb = this.getSeparationProbability(effectiveWind, 'chaff');
    const modifier = Math.random() < sepProb ? 1.0 : 0.15;
    const adjustedWind = effectiveWind * modifier;

    const dragAy = this.applyDrag(
      particle, adjustedWind,
      this.CHAFF_DRAG_COEFF, this.CHAFF_MASS, this.CHAFF_RADIUS
    );

    particle.vy += this.GRAVITY * 0.3 + dragAy;

    const speed = Math.sqrt(particle.vx * particle.vx + particle.vy * particle.vy);
    if (speed > this.TERMINAL_VELOCITY_CHAFF) {
      particle.vx = (particle.vx / speed) * this.TERMINAL_VELOCITY_CHAFF;
      particle.vy = (particle.vy / speed) * this.TERMINAL_VELOCITY_CHAFF;
    }

    particle.x += particle.vx;
    particle.y += particle.vy;
    particle.rotation += particle.vx * 0.05 + (Math.random() - 0.5) * 0.1;
  }
}

class MaterialFlowModule {
  constructor(model) {
    this.model = model;
    this.BLOCKAGE_THRESHOLD = 15;
    this.BLOCKAGE_FACTOR = 0.3;
    this.FEED_X_MIN = 190;
    this.FEED_X_RANGE = 30;
    this.FEED_Y_MIN = 145;
    this.FEED_Y_RANGE = 10;
    this.GRAIN_RATIO = 0.6;
  }

  getBlockageFactor(particleCount) {
    if (particleCount <= this.BLOCKAGE_THRESHOLD) return 1.0;
    const excessRatio = (particleCount - this.BLOCKAGE_THRESHOLD) / this.BLOCKAGE_THRESHOLD;
    const reduction = Math.min(0.7, excessRatio * this.BLOCKAGE_FACTOR);
    return Math.max(0.3, 1.0 - reduction);
  }

  feed(particles, feedRate, model, stats) {
    for (let i = 0; i < feedRate; i++) {
      const x = this.FEED_X_MIN + Math.random() * this.FEED_X_RANGE;
      const y = this.FEED_Y_MIN + Math.random() * this.FEED_Y_RANGE;

      if (Math.random() < this.GRAIN_RATIO) {
        particles.push(model.createGrain(x, y));
        stats.totalGrains++;
      } else {
        particles.push(model.createChaff(x, y));
        stats.totalChaff++;
      }
    }
  }
}

class WinnowingMetricsModule {
  constructor(model) {
    this.model = model;
    this.OPTIMAL_WIND_FOR_CHAFF = 2.5;
    this.CRITICAL_WIND_FOR_GRAIN = 7.0;
  }

  computeTheoreticalWinnowingRate(peakVelocity) {
    if (peakVelocity <= 0) return 0;
    const ratio = peakVelocity / this.OPTIMAL_WIND_FOR_CHAFF;
    if (ratio >= 1.0) {
      return Math.min(95, 80 + 15 * (1 - Math.exp(-(ratio - 1) * 0.5)));
    }
    return Math.max(0, Math.pow(ratio, 2) * 80);
  }

  computeTheoreticalLossRate(peakVelocity) {
    if (peakVelocity <= this.CRITICAL_WIND_FOR_GRAIN) return 0;
    const excess = (peakVelocity - this.CRITICAL_WIND_FOR_GRAIN) / this.CRITICAL_WIND_FOR_GRAIN;
    return Math.min(40, Math.pow(excess, 1.5) * 25);
  }

  computeOptimalFanSpeed(feedRate) {
    const baseOptimal = 55;
    const feedAdjust = (feedRate - 5) * 1.2;
    return Math.max(30, Math.min(85, baseOptimal + feedAdjust));
  }

  computeRates(fanSpeed, feedRate, particleCount) {
    const aero = this.model.aerodynamics;
    const material = this.model.materialFlow;
    const basePeak = aero.getPeakVelocity(fanSpeed);
    const blockageFactor = material.getBlockageFactor(particleCount);
    const effectivePeak = basePeak * blockageFactor;

    return {
      peakWindSpeed: basePeak,
      effectiveWindSpeed: effectivePeak,
      theoreticalWinnowingRate: this.computeTheoreticalWinnowingRate(effectivePeak),
      theoreticalLossRate: this.computeTheoreticalLossRate(effectivePeak),
      blockageFactor: blockageFactor,
      optimalFanSpeed: this.computeOptimalFanSpeed(feedRate)
    };
  }

  computeEfficiency(stats) {
    const {
      cleanGrains = 0, totalGrains = 0,
      chaffRemoved = 0, totalChaff = 0,
      chaffInGrains = 0
    } = stats;

    if (totalGrains === 0 && totalChaff === 0) return 0;

    const grainRecovery = totalGrains > 0 ? (cleanGrains / totalGrains) * 100 : 0;
    const chaffRemoval = totalChaff > 0 ? (chaffRemoved / totalChaff) * 100 : 0;
    const grainPurity = (cleanGrains + chaffInGrains) > 0
      ? (cleanGrains / (cleanGrains + chaffInGrains)) * 100
      : 100;

    return grainRecovery * 0.35 + chaffRemoval * 0.25 + grainPurity * 0.4;
  }

  computeLossRate(stats) {
    if (!stats.totalGrains) return 0;
    return (stats.lostGrains / stats.totalGrains) * 100;
  }
}

const winnowingFan = new WinnowingFanModel();

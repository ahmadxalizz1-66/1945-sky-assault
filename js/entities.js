'use strict';
/* ============================================================
   1945 SKY ASSAULT ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã¢â‚¬Â¦Ãƒâ€šÃ‚Â¡ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã‚Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â Entities
   ============================================================ */

const PLAYER_R = 7;

/* ------------------------------------------------------------
   Player
   ------------------------------------------------------------ */
class Player {
  constructor(game) {
    this.game = game;
    this.x = WORLD.w / 2;
    this.y = WORLD.h - 170;
    this.reset();
  }

  reset() {
    const st = playerStats(this.game.save);
    this.stats = st;
    this.maxHp = st.hull;
    this.hp = st.hull;
    this.dmg = st.dmg;
    this.rate = st.rate;
    this.speed = st.speed;
    this.maxBombs = st.bombs;
    this.bombs = st.bombs;
    this.drones = st.drones;
    this.droneDmg = st.droneDmg;
    this.weaponLevel = 3;
    this.power = 3;
    this.invuln = 2.0;
    this.shieldTime = 0;
    this.shieldCd = 0;
    this.fireTimer = 0.15;
    this.droneTimer = 0.2;
    this.bank = 0;
    this.alive = true;
    this.dronePhase = 0;
    this.damageTaken = 0;
    this.lastHitTime = -99;
  }

  update(dt) {
    const g = this.game;
    // unlimited bomb + shield
    this.bombs = this.maxBombs;
    this.invuln = Math.max(0, this.invuln - dt);
    this.shieldTime = Math.max(0, this.shieldTime - dt);
    this.shieldCd = 0;
    this.dronePhase += dt;

    // keyboard movement
    let mx = 0, my = 0;
    if (g.keys['ArrowLeft'] || g.keys['KeyA']) mx -= 1;
    if (g.keys['ArrowRight'] || g.keys['KeyD']) mx += 1;
    if (g.keys['ArrowUp'] || g.keys['KeyW']) my -= 1;
    if (g.keys['ArrowDown'] || g.keys['KeyS']) my += 1;
    if (mx || my) {
      const len = Math.hypot(mx, my) || 1;
      this.x += (mx / len) * 360 * this.speed * dt;
      this.y += (my / len) * 360 * this.speed * dt;
      this.bank = approach(this.bank, mx * 0.9, dt * 4);
    } else {
      this.bank = approach(this.bank, 0, dt * 5);
    }

    this.x = clamp(this.x, 26, WORLD.w - 26);
    this.y = clamp(this.y, 90, WORLD.h - 34);

    if (!this.alive) return;

    // main guns
    const rapid = this.shieldTime > 0 ? 1.28 : 1;
    const interval = 0.15 / (this.rate * rapid * (1 + 0.025 * (this.weaponLevel - 1)));
    this.fireTimer -= dt;
    if (this.fireTimer <= 0) {
      this.fireTimer += interval;
      this.fire();
    }

    // wingmen
    if (this.drones > 0) {
      this.droneTimer -= dt;
      if (this.droneTimer <= 0) {
        this.droneTimer += 0.42;
        this.fireDrones();
      }
    }
  }

  fire() {
    const spreads = {
      1: [-7, 7],
      2: [-13, 0, 13],
      3: [-19, -6.5, 6.5, 19],
      4: [-25, -12.5, 0, 12.5, 25],
      5: [-31, -18.5, -6.5, 6.5, 18.5, 31]
    };
    const xs = spreads[this.weaponLevel] || spreads[1];
    const mult = 1 + 0.10 * (this.weaponLevel - 1) + 0.12 * this.power;
    const dmg = this.dmg * mult * (this.shieldTime > 0 ? 1.15 : 1);
    for (let i = 0; i < xs.length; i++) {
      const bx = this.x + xs[i];
      this.game.bullets.push(new Bullet(bx, this.y - 26, xs[i] * 1.4, -940, dmg, 'player'));
    }
    this.game.muzzleFlash(this.x, this.y - 30);
    // gun SFX removed by request
  }

  fireDrones() {
    const offsets = this.drones === 2 ? [-46, 46] : [-46];
    const powerMul = 1 + 0.12 * this.power;
    offsets.forEach((ox, i) => {
      const px = this.x + ox;
      const py = this.y + 8 + Math.sin(this.dronePhase * 3 + i * 2) * 3;
      this.game.bullets.push(new Bullet(px, py - 8, ox * 0.6, -880, this.droneDmg * powerMul, 'player'));
    });
  }

  hit(dmg) {
    if (!this.alive || this.invuln > 0 || this.shieldTime > 0) return false;
    this.hp -= dmg;
    this.damageTaken += dmg;
    this.lastHitTime = this.game.stageTime;
    this.invuln = 1.5;
    this.weaponLevel = Math.max(1, this.weaponLevel - 1);
    this.game.shake(13);
    this.game.flash = Math.max(this.game.flash, 0.35);
    this.game.addExplosion(this.x, this.y, 12, false);
    sound.hit();
    if (this.hp <= 0) {
      this.hp = 0;
      this.alive = false;
      this.game.playerDown();
    }
    return true;
  }

  heal(amount) {
    this.hp = Math.min(this.maxHp, this.hp + amount);
  }
}

/* ------------------------------------------------------------
   Bullets
   ------------------------------------------------------------ */
class Bullet {
  constructor(x, y, vx, vy, dmg, side, opts) {
    opts = opts || {};
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.dmg = dmg;
    this.side = side;
    this.r = opts.r || (side === 'player' ? 4 : 5.5);
    this.life = opts.life || 3.2;
    this.dead = false;
    this.color = opts.color || '#ff2a4b';
    this.wobble = opts.wobble || 0;
    this.age = 0;
  }

  update(dt) {
    this.age += dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (this.wobble) this.x += Math.sin(this.age * 9) * this.wobble * dt;
    this.life -= dt;
    if (this.life <= 0 || this.y < -40 || this.y > WORLD.h + 40 ||
        this.x < -50 || this.x > WORLD.w + 50) {
      this.dead = true;
    }
  }
}

/* ------------------------------------------------------------
   Enemy aircraft
   ------------------------------------------------------------ */
class Enemy {
  constructor(game, kind, x, y, opts) {
    opts = opts || {};
    const base = ENEMY_TYPES[kind] || ENEMY_TYPES.scout;
    this.game = game;
    this.kind = kind;
    this.x = x;
    this.y = y;
    this.baseX = x;
    this.spawnT = 0;
    this.t = 0;
    this.phase = Math.random() * TAU;
    this.hp = base.hp * game.stage.hpMul * (opts.hpMul || 1);
    this.maxHp = this.hp;
    this.speed = base.speed * game.stage.speedMul * (opts.speedMul || 1);
    this.r = base.r * 1.5;
    this.score = base.score;
    this.coins = base.coins;
    this.dropChance = base.drop;
    this.path = opts.path || 'straight';
    this.amp = opts.amp || 32;
    this.dir = opts.dir || 1;
    this.vx = opts.vx || 0;
    this.vy = opts.vy || this.speed;
    this.fireTimer = 0.9 + Math.random() * 1.4;
    this.dead = false;
    this.flash = 0;
    this.entered = false;
    this.hpBar = 0;
  }

  update(dt) {
    this.t += dt;
    this.flash = Math.max(0, this.flash - dt * 8);

    switch (this.path) {
      case 'sway':
        this.y += this.vy * dt;
        this.x = this.baseX + Math.sin(this.t * 1.7 + this.phase) * this.amp;
        break;
      case 'snake':
        this.y += this.vy * dt * 0.92;
        this.x = this.baseX + Math.sin(this.t * 2.5 + this.phase) * this.amp * 1.7;
        break;
      case 'cross':
        this.x += this.vx * dt;
        this.y += this.vy * dt * 0.75;
        break;
      case 'dive':
        if (this.kind === 'kamikaze' && this.game.player.alive) {
          const p = this.game.player;
          const dx = p.x - this.x;
          this.x += clamp(dx * 1.2, -220, 220) * dt;
          this.y += this.vy * dt * 1.12;
        } else {
          this.y += this.vy * dt * 1.15;
          this.x = this.baseX + Math.sin(this.t * 2.2 + this.phase) * 46;
        }
        break;
      default:
        this.y += this.vy * dt;
        this.x += this.vx * dt;
    }

    if (this.y > 40) this.entered = true;

    // shooting
    const g = this.game;
    if (this.entered && g.player.alive && this.y > 50 && this.y < WORLD.h - 170) {
      this.fireTimer -= dt;
      if (this.fireTimer <= 0) {
        const baseCd = {
          bomber: 0.85, ace: 0.65, scout: 0.9, diver: 0.75,
          interceptor: 0.55, kamikaze: 0.9, gunship: 0.75, elite: 0.6
        }[this.kind] || 0.9;
        this.fireTimer = (baseCd / g.stage.fireMul) * (0.8 + Math.random() * 0.25);
        this.fire();
      }
    }

    if (this.y > WORLD.h + 70 || this.y < -140 ||
        this.x < -100 || this.x > WORLD.w + 100) {
      this.dead = true;
    }
  }

  fire() {
    const g = this.game;
    const spd = g.stage.bulletSpeed * 1.08; // extra speed
    const dmg = g.stage.bulletDamage;
    const p = g.player;
    const aim = Math.atan2(p.y - this.y, p.x - this.x);

    const shot = (x, y, a, mul, dmul, r) => {
      g.spawnEnemyBullet(x, y, a, spd * (mul || 1), dmg * (dmul || 1), r || 4.2);
    };

    if (this.kind === 'ace') {
      // 3-round aimed burst (gunfire).
      for (let i = -2; i <= 2; i++) shot(this.x + i * 4, this.y + 18, aim + i * 0.1, 1.3, 0.9);
      // enemy shot SFX removed by request
    } else if (this.kind === 'interceptor') {
      // fast twin machine guns
      shot(this.x - 8, this.y + 18, aim - 0.05, 1.35, 0.8);
      shot(this.x + 8, this.y + 18, aim + 0.05, 1.35, 0.8);
      shot(this.x, this.y + 22, aim, 1.3, 0.75);
      // enemy shot SFX removed by request
    } else if (this.kind === 'bomber') {
      // defensive gun turrets firing aimed bursts (no magic orbs)
      [-18, 0, 18].forEach((ox) => {
        shot(this.x + ox, this.y + 18, aim + ox * 0.004, 1.0, 0.85);
      });
      shot(this.x - 10, this.y + 10, aim - 0.22, 0.95, 0.75);
      shot(this.x + 10, this.y + 10, aim + 0.22, 0.95, 0.75);
      // enemy shot SFX removed by request
    } else if (this.kind === 'gunship') {
      // heavy gunship: wide aimed volley
      for (let i = -2; i <= 2; i++) shot(this.x + i * 7, this.y + 18, aim + i * 0.1, 1.08, 0.9);
      shot(this.x - 20, this.y + 8, aim - 0.32, 0.98, 0.75);
      shot(this.x + 20, this.y + 8, aim + 0.32, 0.98, 0.75);
      // enemy shot SFX removed by request
    } else if (this.kind === 'elite') {
      // elite ace: dense aimed fan
      for (let i = -3; i <= 3; i++) shot(this.x + i * 4, this.y + 18, aim + i * 0.1, 1.22, 0.92);
      // enemy shot SFX removed by request
    } else if (this.kind === 'wraith') {
      // fast cross burst
      for (let i = -1; i <= 1; i++) shot(this.x + i * 8, this.y + 14, aim + i * 0.16, 1.35, 0.85);
      shot(this.x, this.y + 20, aim, 1.55, 0.7);
      // enemy shot SFX removed by request
    } else if (this.kind === 'juggernaut') {
      // heavy wall of gunfire
      for (let i = -4; i <= 4; i++) shot(this.x + i * 8, this.y + 24, aim + i * 0.08, 1.0, 1.0, 4.8);
      for (let i = -1; i <= 1; i++) shot(this.x + i * 20, this.y + 10, aim + i * 0.22, 0.95, 0.85, 4.6);
      // enemy shot SFX removed by request
    } else if (this.kind === 'kamikaze') {
      // fires a snap shot, then commits to a ramming dive
      shot(this.x, this.y + 18, aim, 1.3, 0.8);
      this.path = 'dive';
      this.vy = Math.max(this.vy, this.speed * 1.7);
      const dx = p.x - this.x;
      this.vx = clamp(dx * 0.9, -180, 180);
      // enemy shot SFX removed by request
    } else if (this.kind === 'diver') {
      // fast strafing pair
      shot(this.x - 4, this.y + 16, aim - 0.04, 1.25, 0.8);
      shot(this.x + 4, this.y + 16, aim + 0.04, 1.25, 0.8);
      // enemy shot SFX removed by request
    } else {
      // scout: light twin burst
      shot(this.x - 4, this.y + 16, aim - 0.06, 1.15, 1.0);
      shot(this.x + 4, this.y + 16, aim + 0.06, 1.15, 1.0);
      // enemy shot SFX removed by request
    }
  }
}

/* ------------------------------------------------------------
   Boss
   ------------------------------------------------------------ */
class Boss {
  constructor(game, cfg, hpTotal, stage) {
    this.game = game;
    this.cfg = cfg;
    this.maxHp = hpTotal;
    this.hp = hpTotal;
    this.x = WORLD.w / 2;
    this.y = -240;
    this.t = 0;
    this.entryT = 0;
    this.entered = false;
    this.tilt = 0;
    this.flash = 0;
    this.dying = false;
    this.dyingT = 0;
    this.smokeTimer = 0;
    this.parts = [];

    const eCount = cfg.engines.length;
    const tCount = cfg.turrets.length;
    const engineShare = eCount === 4 ? 0.13 : 0.18;
    const turretShare = tCount ? (eCount === 4 ? 0.06 : 0.08) : 0;
    const coreShare = 1 - eCount * engineShare - tCount * turretShare;

    cfg.engines.forEach((pos, i) => {
      const names = ['L. OUTER ENGINE', 'L. INNER ENGINE', 'R. INNER ENGINE', 'R. OUTER ENGINE'];
      this.parts.push({
        type: 'engine', name: names[i] || ('ENGINE ' + (i + 1)),
        rx: pos[0], ry: pos[1], r: 30,
        hp: hpTotal * engineShare, maxHp: hpTotal * engineShare,
        destroyed: false, flash: 0, fireTimer: 1 + Math.random() * 1.6
      });
    });
    cfg.turrets.forEach((pos, i) => {
      this.parts.push({
        type: 'turret', name: 'TURRET ' + (i + 1),
        rx: pos[0], ry: pos[1], r: 20,
        hp: hpTotal * turretShare, maxHp: hpTotal * turretShare,
        destroyed: false, flash: 0, fireTimer: 1.4 + Math.random()
      });
    });
    this.corePart = {
      type: 'core', name: 'TARGET CORE',
      rx: cfg.core[0], ry: cfg.core[1], r: cfg.coreR,
      hp: hpTotal * coreShare, maxHp: hpTotal * coreShare,
      destroyed: false, flash: 0, fireTimer: 0
    };
    this.parts.push(this.corePart);

    this.radialTimer = 3.2;
    this.fanTimer = 2.2;
    this.spiralTimer = 1.4;
    this.spiralAngle = Math.random() * TAU;
    this.stage = stage;
  }

  get coreRatio() {
    return clamp(this.corePart.hp / this.corePart.maxHp, 0, 1);
  }

  get allEnginesDown() {
    return this.parts.every((p) => p.type !== 'engine' || p.destroyed);
  }

  update(dt) {
    this.t += dt;
    this.flash = Math.max(0, this.flash - dt * 5);

    if (!this.entered) {
      this.entryT += dt;
      const k = clamp(this.entryT / 2.6, 0, 1);
      this.y = lerp(-240, 178, easeOut(k));
      this.x = WORLD.w / 2;
      if (k >= 1) this.entered = true;
      this.parts.forEach((p) => (p.flash = Math.max(0, p.flash - dt * 5)));
      return;
    }

    if (this.dying) {
      this.dyingT += dt;
      this.y += 8 * dt;
      this.parts.forEach((p) => (p.flash = Math.max(0, p.flash - dt * 5)));
      return;
    }

    // hover / sway
    this.x = WORLD.w / 2 + Math.sin(this.t * 0.55) * 132;
    this.y = 178 + Math.sin(this.t * 0.9) * 7;
    this.tilt = Math.cos(this.t * 0.55) * 0.035;

    const stage = this.stage;
    let phaseMul = this.coreRatio > 0.6 ? 1.1 : this.coreRatio > 0.3 ? 1.4 : 1.75;
    if (this.allEnginesDown) phaseMul += 0.28;
    const fm = stage.fireMul * phaseMul;
    const spd = stage.bulletSpeed;
    const dmg = stage.bulletDamage;

    // part emitters
    this.parts.forEach((part) => {
      part.flash = Math.max(0, part.flash - dt * 5);
      if (part.destroyed || part.type === 'core') return;
      part.fireTimer -= dt;
      if (part.fireTimer <= 0) {
        const base = part.type === 'engine' ? this.cfg.engineFire : 2.6;
        part.fireTimer = (base / fm) * (0.85 + Math.random() * 0.3);
        const wx = this.x + part.rx, wy = this.y + part.ry;
        const aim = Math.atan2(this.game.player.y - wy, this.game.player.x - wx);
        if (part.type === 'engine') {
          this.game.spawnEnemyBullet(wx, wy + 30, aim - 0.09, spd * 1.02, dmg * 0.9);
          this.game.spawnEnemyBullet(wx, wy + 30, aim + 0.09, spd * 1.02, dmg * 0.9);
        } else {
          for (let i = -1; i <= 1; i++) {
            this.game.spawnEnemyBullet(wx, wy + 12, aim + i * 0.2, spd * 1.06, dmg * 0.8);
          }
        }
      }
    });

    // heavy aimed volleys from core (gunfire, not orbs)
    this.radialTimer -= dt;
    if (this.radialTimer <= 0 && this.game.ebullets.length < BALANCE.maxEnemyBullets) {
      this.radialTimer = 2.4 / fm;
      const aimBase = Math.atan2(this.game.player.y - (this.y + this.corePart.ry), this.game.player.x - (this.x + this.corePart.rx));
      const n = Math.max(6, Math.floor(this.cfg.radial / 2) + 4);
      for (let i = 0; i < n; i++) {
        const a = aimBase + (i - (n - 1) / 2) * 0.16;
        this.game.spawnEnemyBullet(this.x + this.corePart.rx + (i - (n-1)/2)*4, this.y + this.corePart.ry + 10,
          a, spd * (0.95 + (i%2)*0.08), dmg * 0.9, 4.4);
      }
      // enemy shot SFX removed by request
    }

    // aimed gun volley
    this.fanTimer -= dt;
    if (this.fanTimer <= 0 && this.game.ebullets.length < BALANCE.maxEnemyBullets) {
      this.fanTimer = 1.6 / fm;
      const n = this.cfg.fan + 2;
      const aim = Math.atan2(this.game.player.y - this.y, this.game.player.x - this.x);
      for (let i = 0; i < n; i++) {
        const a = aim + (i - (n - 1) / 2) * 0.11;
        this.game.spawnEnemyBullet(this.x + (i - (n - 1) / 2) * 6, this.y + 60, a, spd * 1.18, dmg, 4.4);
      }
      // enemy shot SFX removed by request
    }

    // second-phase pressure: extra aimed sweeps (gunfire)
    if (this.cfg.spiral && this.coreRatio < 0.6) {
      this.spiralTimer -= dt;
      if (this.spiralTimer <= 0 && this.game.ebullets.length < BALANCE.maxEnemyBullets) {
        this.spiralTimer = 0.22 / fm;
        const aim = Math.atan2(this.game.player.y - this.y, this.game.player.x - this.x);
        const sweep = Math.sin(this.spiralAngle) * 0.55;
        for (let i = -1; i <= 1; i++) {
          const a = aim + sweep + i * 0.12;
          this.game.spawnEnemyBullet(this.x + i * 10, this.y + 40, a, spd * 1.05, dmg * 0.85, 4.2);
        }
        this.spiralAngle += 0.45;
        // enemy shot SFX removed by request
      }
    }

    // burning smoke
    this.smokeTimer -= dt;
    if (this.smokeTimer <= 0) {
      this.smokeTimer = 0.09;
      this.parts.forEach((p) => {
        if (!p.destroyed) return;
        const wx = this.x + p.rx + rand(-8, 8);
        const wy = this.y + p.ry + rand(-6, 10);
        this.game.addSmoke(wx, wy, 10 + Math.random() * 8, 0.7);
        if (Math.random() < 0.5) this.game.addFire(wx, wy + 4, 7 + Math.random() * 6, 0.35);
      });
    }
  }

  hitPart(part, dmg) {
    if (part.destroyed || this.dying) return;
    part.hp -= dmg;
    part.flash = 1;
    this.flash = Math.max(this.flash, 0.55);
    this.hp = Math.max(0, this.hp - dmg);
    if (part.hp <= 0) {
      part.hp = 0;
      part.destroyed = true;
      this.game.onBossPartDestroyed(this, part);
      if (part.type === 'core') {
        this.dying = true;
        this.dyingT = 0;
        this.game.onBossCoreDestroyed(this);
      }
    }
  }

  hitTest(bx, by) {
    for (let i = 0; i < this.parts.length; i++) {
      const p = this.parts[i];
      if (p.destroyed && p.type !== 'core') continue;
      const px = this.x + p.rx, py = this.y + p.ry;
      const rr = p.r + 4;
      if (dist2(bx, by, px, py) <= rr * rr) return p;
    }
    return null;
  }
}

/* ------------------------------------------------------------
   Power-ups
   ------------------------------------------------------------ */
class PowerUp {
  constructor(game, type, x, y) {
    this.game = game;
    this.type = type;
    this.x = x;
    this.y = y;
    this.vy = 62;
    this.seed = Math.random() * TAU;
    this.t = 0;
    this.dead = false;
    this.magnet = false;
    this.r = 15;
  }

  update(dt) {
    this.t += dt;
    const p = this.game.player;
    const d2 = dist2(this.x, this.y, p.x, p.y);
    if (p.alive && d2 < 135 * 135) this.magnet = true;

    if (this.magnet && p.alive) {
      const dx = p.x - this.x, dy = p.y - this.y;
      const d = Math.hypot(dx, dy) || 1;
      const sp = 420;
      this.x += (dx / d) * sp * dt;
      this.y += (dy / d) * sp * dt;
    } else {
      this.y += this.vy * dt;
      this.x += Math.sin(this.t * 2 + this.seed) * 22 * dt;
    }

    if (this.y > WORLD.h + 40) this.dead = true;
  }
}

/* ------------------------------------------------------------
   Particles
   ------------------------------------------------------------ */
class Particle {
  constructor(opts) {
    this.kind = opts.kind || 'fire';
    this.x = opts.x;
    this.y = opts.y;
    this.vx = opts.vx || 0;
    this.vy = opts.vy || 0;
    this.size = opts.size || 6;
    this.life = opts.life || 0.6;
    this.maxLife = this.life;
    this.color = opts.color;
    this.text = opts.text;
    this.rot = opts.rot || 0;
    this.spin = opts.spin || 0;
    this.drag = opts.drag == null ? 2.2 : opts.drag;
    this.grow = opts.grow || 0;
    this.dead = false;
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vx *= Math.max(0, 1 - this.drag * dt);
    this.vy *= Math.max(0, 1 - this.drag * dt);
    if (this.kind === 'smoke') this.vy -= 14 * dt;
    if (this.kind === 'text') this.vy += 30 * dt;
    this.rot += this.spin * dt;
    this.size += this.grow * dt;
    this.life -= dt;
    if (this.life <= 0) this.dead = true;
  }
}


// Main game: rendering, loop, collision, waves
let game = null;

class Game {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.width = 0;
        this.height = 0;
        this.dpr = 1;

        this.player = null;
        this.map = null;
        this.enemies = [];
        this.projectiles = [];
        this.pickups = [];
        this.particles = [];
        this.floatTexts = [];

        this.camera = { x: 0, y: 0 };
        this.cameraShake = 0;
        this.lastTime = 0;
        this.running = false;
        this.paused = false;

        this.wave = 1;
        this.waveTimer = 0;
        this.waveSpawnQueue = [];
        this.score = 0;
        this.sessionCoins = 0;
        this.totalKills = 0;
        this.bossSpawned = false;

        this.messageText = '';
        this.messageColor = '#ffffff';
        this.messageTimer = 0;

        this.onGameEnd = null;

        this.resize();
        window.addEventListener('resize', () => this.resize());
        Input.setupMouse(canvas);
    }

    resize() {
        this.dpr = Math.min(window.devicePixelRatio || 1, 2);
        this.width = window.innerWidth;
        this.height = window.innerHeight;
        this.canvas.width = this.width * this.dpr;
        this.canvas.height = this.height * this.dpr;
        this.canvas.style.width = this.width + 'px';
        this.canvas.style.height = this.height + 'px';
        this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }

    start(mapId) {
        this.map = Maps.get(mapId);
        const data = Storage.get();
        const spawn = this.findSpawn();
        this.player = new Player(spawn.x, spawn.y, data.blob);
        this.player.setWeapon(data.equippedWeapon);

        this.enemies = [];
        this.projectiles = [];
        this.pickups = [];
        this.particles = [];
        this.floatTexts = [];

        this.wave = 1;
        this.waveTimer = 0;
        this.waveSpawnQueue = [];
        this.score = 0;
        this.sessionCoins = 0;
        this.totalKills = 0;
        this.bossSpawned = false;
        this.cameraShake = 0;

        this.spawnInitialPickups();
        this.startWave();

        this.running = true;
        this.paused = false;
        this.lastTime = performance.now();
        Input.reset();
        requestAnimationFrame((t) => this.loop(t));
    }

    findSpawn() {
        // Center of map, but offset if blocked
        const cx = this.map.bounds.x + this.map.bounds.w / 2;
        const cy = this.map.bounds.y + this.map.bounds.h / 2;
        for (const w of this.map.walls) {
            if (cx > w.x - 30 && cx < w.x + w.w + 30 && cy > w.y - 30 && cy < w.y + w.h + 30) {
                return { x: cx + 80, y: cy + 80 };
            }
        }
        return { x: cx, y: cy };
    }

    spawnInitialPickups() {
        // Drop a couple of pickups to find on the map
        const count = 3;
        for (let i = 0; i < count; i++) {
            const types = ['health', 'speed', 'damage', 'shield', 'multishot'];
            const t = types[Math.floor(Math.random() * types.length)];
            const pos = this.randomFreePos(40);
            if (pos) this.pickups.push(new Pickup(pos.x, pos.y, t));
        }

        // Drop a weapon pickup (random unowned, or random if all owned)
        const data = Storage.get();
        const allWeapons = Weapons.all().map(w => w.id).filter(id => id !== 'pistol');
        const unowned = allWeapons.filter(id => !data.unlockedWeapons.includes(id));
        const candidates = unowned.length ? unowned : allWeapons;
        const wId = candidates[Math.floor(Math.random() * candidates.length)];
        const pos = this.randomFreePos(40);
        if (pos) this.pickups.push(new Pickup(pos.x, pos.y, 'weapon', { weaponId: wId }));
    }

    randomFreePos(minDist = 50) {
        for (let i = 0; i < 30; i++) {
            const x = this.map.bounds.x + 80 + Math.random() * (this.map.bounds.w - 160);
            const y = this.map.bounds.y + 80 + Math.random() * (this.map.bounds.h - 160);
            let blocked = false;
            for (const w of this.map.walls) {
                if (x > w.x - 30 && x < w.x + w.w + 30 && y > w.y - 30 && y < w.y + w.h + 30) {
                    blocked = true;
                    break;
                }
            }
            if (blocked) continue;
            // Stay away from player
            if (this.player && Math.hypot(x - this.player.x, y - this.player.y) < 200) continue;
            return { x, y };
        }
        return null;
    }

    startWave() {
        this.waveSpawnQueue = [];
        const types = this.map.enemyTypes;
        const diff = this.map.difficulty;
        const isBossWave = this.wave % 5 === 0;

        if (isBossWave) {
            this.waveSpawnQueue.push({ type: 'boss', delay: 0.5 });
            // Add some adds
            const adds = Math.floor(2 + this.wave / 5);
            for (let i = 0; i < adds; i++) {
                this.waveSpawnQueue.push({
                    type: types[Math.floor(Math.random() * types.length)],
                    delay: 1 + i * 0.5
                });
            }
            this.showMessage(`VÅG ${this.wave} - BOSS!`, '#ff3b3b', 2.5);
        } else {
            const count = Math.floor(4 + this.wave * 1.6 * diff);
            for (let i = 0; i < count; i++) {
                this.waveSpawnQueue.push({
                    type: types[Math.floor(Math.random() * types.length)],
                    delay: 0.3 + i * (0.5 - Math.min(0.3, this.wave * 0.02))
                });
            }
            this.showMessage(`Våg ${this.wave}`, '#4ecdc4', 1.5);
        }

        // Update HUD
        document.getElementById('hud-wave').textContent = `Våg ${this.wave}`;
    }

    loop(time) {
        if (!this.running) return;
        const dt = Math.min(0.05, (time - this.lastTime) / 1000);
        this.lastTime = time;
        if (!this.paused) this.update(dt);
        this.render();
        requestAnimationFrame((t) => this.loop(t));
    }

    update(dt) {
        // Spawn enemies
        if (this.waveSpawnQueue.length > 0) {
            this.waveSpawnQueue[0].delay -= dt;
            while (this.waveSpawnQueue.length && this.waveSpawnQueue[0].delay <= 0) {
                const item = this.waveSpawnQueue.shift();
                this.spawnEnemy(item.type);
            }
        }

        // Update player
        this.player.update(dt, Input.state, this.map.walls, this.map.bounds, this.projectiles, this);

        // Update enemies
        for (const e of this.enemies) {
            e.update(dt, this.player, this.map.walls, this.map.bounds, this.projectiles, this);
        }

        // Update projectiles
        for (const p of this.projectiles) {
            p.update(dt, this.map.walls, this.map.bounds);
        }

        // Projectile hits
        this.checkProjectileCollisions();

        // Update pickups
        for (const p of this.pickups) {
            p.update(dt, this.player);
        }

        // Update particles
        for (const p of this.particles) {
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vx *= Math.pow(0.1, dt);
            p.vy *= Math.pow(0.1, dt);
            p.life -= dt;
        }

        // Update float texts
        for (const t of this.floatTexts) {
            t.y -= 40 * dt;
            t.life -= dt;
        }

        // Cleanup
        this.enemies = this.enemies.filter(e => {
            if (!e.alive) {
                this.handleEnemyDeath(e);
                return false;
            }
            return true;
        });
        this.projectiles = this.projectiles.filter(p => p.alive);
        this.pickups = this.pickups.filter(p => p.alive);
        this.particles = this.particles.filter(p => p.life > 0);
        this.floatTexts = this.floatTexts.filter(t => t.life > 0);

        // Check wave completion
        if (this.waveSpawnQueue.length === 0 && this.enemies.length === 0) {
            this.waveTimer += dt;
            if (this.waveTimer > 2) {
                this.waveTimer = 0;
                this.wave += 1;
                Storage.addCoins(5);
                this.sessionCoins += 5;
                this.player.heal(20);

                // Spawn a fresh pickup between waves
                if (Math.random() < 0.6) {
                    const pos = this.randomFreePos(50);
                    if (pos) {
                        const types = ['health', 'speed', 'damage', 'shield', 'multishot'];
                        this.pickups.push(new Pickup(pos.x, pos.y, types[Math.floor(Math.random() * types.length)]));
                    }
                }
                if (this.wave % 3 === 0) {
                    // Drop a random weapon
                    const data = Storage.get();
                    const allWeapons = Weapons.all().map(w => w.id).filter(id => id !== 'pistol');
                    const unowned = allWeapons.filter(id => !data.unlockedWeapons.includes(id));
                    const candidates = unowned.length ? unowned : allWeapons;
                    const wId = candidates[Math.floor(Math.random() * candidates.length)];
                    const pos = this.randomFreePos(50);
                    if (pos) this.pickups.push(new Pickup(pos.x, pos.y, 'weapon', { weaponId: wId }));
                }

                this.startWave();
            }
        } else {
            this.waveTimer = 0;
        }

        // Check player death
        if (this.player.hp <= 0) {
            this.endGame(false);
            return;
        }

        // Camera follow with shake
        const targetX = this.player.x - this.width / 2;
        const targetY = this.player.y - this.height / 2;
        this.camera.x += (targetX - this.camera.x) * Math.min(1, dt * 8);
        this.camera.y += (targetY - this.camera.y) * Math.min(1, dt * 8);
        if (this.cameraShake > 0) {
            this.camera.x += (Math.random() - 0.5) * this.cameraShake * 12;
            this.camera.y += (Math.random() - 0.5) * this.cameraShake * 12;
            this.cameraShake -= dt * 4;
            if (this.cameraShake < 0) this.cameraShake = 0;
        }

        // Update HUD
        this.updateHUD();
    }

    spawnEnemy(type) {
        // Spawn at edge near player but not on top
        let pos = null;
        for (let attempt = 0; attempt < 20; attempt++) {
            const angle = Math.random() * Math.PI * 2;
            const dist = 350 + Math.random() * 200;
            const x = this.player.x + Math.cos(angle) * dist;
            const y = this.player.y + Math.sin(angle) * dist;
            const b = this.map.bounds;
            if (x < b.x + 40 || x > b.x + b.w - 40 || y < b.y + 40 || y > b.y + b.h - 40) continue;
            let blocked = false;
            for (const w of this.map.walls) {
                if (x > w.x - 30 && x < w.x + w.w + 30 && y > w.y - 30 && y < w.y + w.h + 30) {
                    blocked = true; break;
                }
            }
            if (!blocked) { pos = { x, y }; break; }
        }
        if (!pos) {
            const b = this.map.bounds;
            pos = { x: b.x + 100, y: b.y + 100 };
        }
        const hpMul = 1 + (this.wave - 1) * 0.08;
        const enemy = new Enemy(type, pos.x, pos.y, hpMul, this.map.theme);
        this.enemies.push(enemy);
        // Spawn poof
        this.spawnParticles(pos.x, pos.y, this.map.theme.particle, 8);
    }

    checkProjectileCollisions() {
        for (const p of this.projectiles) {
            if (!p.alive) continue;
            if (p.owner === 'player') {
                for (const e of this.enemies) {
                    if (!e.alive || e.spawnTime > 0) continue;
                    if (p.hitEnemies.has(e)) continue;
                    const dx = p.x - e.x;
                    const dy = p.y - e.y;
                    if (dx * dx + dy * dy < (p.size + e.radius) * (p.size + e.radius)) {
                        e.takeDamage(p.damage, p.vx * 0.05, p.vy * 0.05);
                        this.floatTexts.push({
                            x: e.x, y: e.y - e.radius, text: `-${p.damage|0}`,
                            color: '#ffe66d', life: 0.6
                        });
                        this.spawnParticles(p.x, p.y, p.color, 5);

                        if (p.explosive) {
                            this.explode(p.x, p.y, p.weapon.explosionRadius || 80, p.damage * 0.7);
                            p.alive = false;
                            break;
                        }

                        if (p.piercing) {
                            p.hitEnemies.add(e);
                        } else {
                            p.alive = false;
                            break;
                        }
                    }
                }
            } else if (p.owner === 'enemy') {
                const dx = p.x - this.player.x;
                const dy = p.y - this.player.y;
                if (dx * dx + dy * dy < (p.size + this.player.radius) * (p.size + this.player.radius)) {
                    if (this.player.takeDamage(p.damage)) {
                        this.cameraShake = Math.max(this.cameraShake, 0.3);
                    }
                    this.spawnParticles(p.x, p.y, '#ff8888', 4);
                    p.alive = false;
                }
            }
        }
    }

    explode(x, y, radius, damage) {
        // Damage all enemies in radius
        for (const e of this.enemies) {
            if (!e.alive) continue;
            const dx = e.x - x, dy = e.y - y;
            const d = Math.hypot(dx, dy);
            if (d < radius + e.radius) {
                const dmg = damage * (1 - d / (radius + e.radius));
                e.takeDamage(dmg, dx * 0.1, dy * 0.1);
                this.floatTexts.push({
                    x: e.x, y: e.y - e.radius, text: `-${dmg|0}`,
                    color: '#ff8c3c', life: 0.6
                });
            }
        }
        // Damage player too if close
        const pdx = this.player.x - x;
        const pdy = this.player.y - y;
        if (Math.hypot(pdx, pdy) < radius + this.player.radius) {
            this.player.takeDamage(damage * 0.5);
        }
        this.cameraShake = Math.max(this.cameraShake, 0.6);
        this.spawnParticles(x, y, '#ff8c3c', 30, 200);
        this.spawnParticles(x, y, '#ffe66d', 15, 250);
    }

    enemyExplosion(x, y, radius, damage) {
        const pdx = this.player.x - x;
        const pdy = this.player.y - y;
        if (Math.hypot(pdx, pdy) < radius + this.player.radius) {
            this.player.takeDamage(damage);
        }
        this.cameraShake = Math.max(this.cameraShake, 0.5);
        this.spawnParticles(x, y, '#ffd23f', 24, 180);
        this.spawnParticles(x, y, '#ff6b6b', 16, 200);
    }

    handleEnemyDeath(e) {
        const def = e.def;
        Storage.addCoins(def.coins);
        Storage.addXP(def.xp);
        this.score += def.xp * 10;
        this.sessionCoins += def.coins;
        this.totalKills += 1;

        // Spawn drops
        if (Math.random() < 0.15) {
            this.pickups.push(new Pickup(e.x, e.y, 'health'));
        } else if (Math.random() < 0.08) {
            const types = ['speed', 'damage', 'shield', 'multishot'];
            this.pickups.push(new Pickup(e.x, e.y, types[Math.floor(Math.random() * types.length)]));
        } else {
            // Coin drop
            const value = e.type === 'boss' ? 10 : 1;
            this.pickups.push(new Pickup(e.x, e.y, 'coin', { value }));
        }

        // Particles
        this.spawnParticles(e.x, e.y, e.color, 12, 150);

        // Boss reward
        if (e.type === 'boss') {
            this.cameraShake = Math.max(this.cameraShake, 1);
            this.spawnParticles(e.x, e.y, '#ffd700', 40, 250);
            // Unlock next map
            const mapIds = Maps.all().map(m => m.id);
            const data = Storage.get();
            const nextLocked = mapIds.find(id => !data.unlockedMaps.includes(id));
            if (nextLocked) {
                Storage.unlockMap(nextLocked);
                this.showMessage(`Bana upplåst: ${Maps.get(nextLocked).name}!`, '#ffd700', 3);
            } else {
                this.showMessage(`Boss besegrad!`, '#ffd700', 2);
            }
            // Drop a guaranteed weapon
            const allWeapons = Weapons.all().map(w => w.id).filter(id => id !== 'pistol');
            const unowned = allWeapons.filter(id => !data.unlockedWeapons.includes(id));
            if (unowned.length) {
                const wId = unowned[Math.floor(Math.random() * unowned.length)];
                this.pickups.push(new Pickup(e.x + 30, e.y, 'weapon', { weaponId: wId }));
            }
        }
    }

    spawnParticles(x, y, color, count, speed = 100) {
        for (let i = 0; i < count; i++) {
            const a = Math.random() * Math.PI * 2;
            const s = (0.4 + Math.random() * 0.6) * speed;
            this.particles.push({
                x, y,
                vx: Math.cos(a) * s,
                vy: Math.sin(a) * s,
                size: 2 + Math.random() * 3,
                color,
                life: 0.4 + Math.random() * 0.5,
                maxLife: 0.6
            });
        }
    }

    showMessage(text, color = '#fff', duration = 1.5) {
        this.messageText = text;
        this.messageColor = color;
        this.messageTimer = duration;
        const el = document.getElementById('game-message');
        el.textContent = text;
        el.style.color = color;
        el.classList.add('show');
        setTimeout(() => el.classList.remove('show'), duration * 1000);
    }

    updateHUD() {
        const hpRatio = Math.max(0, this.player.hp / this.player.maxHp);
        document.getElementById('hp-fill').style.width = (hpRatio * 100) + '%';
        document.getElementById('hp-text').textContent = Math.ceil(this.player.hp);
        document.getElementById('hud-score').textContent = `Score: ${this.score}`;
        document.getElementById('weapon-display').textContent = this.player.weapon ? this.player.weapon.name : '-';
        document.getElementById('ammo-display').textContent = '∞';

        // Powerup indicators
        const indicators = [];
        if (this.player.powerups.shield > 0) indicators.push({ icon: '🛡', text: 'SHIELD' });
        if (this.player.powerups.speedBoost > 0) indicators.push({ icon: '⚡', text: 'SPEED ' + Math.ceil(this.player.powerups.speedBoost) });
        if (this.player.powerups.damageBoost > 0) indicators.push({ icon: '⚔', text: 'DMG ' + Math.ceil(this.player.powerups.damageBoost) });
        if (this.player.powerups.multiShot > 0) indicators.push({ icon: '✦', text: 'MULTI ' + Math.ceil(this.player.powerups.multiShot) });
        const container = document.getElementById('powerup-indicators');
        container.innerHTML = indicators.map(i => `<div class="powerup-indicator">${i.icon} ${i.text}</div>`).join('');

        // Dash cooldown visual
        const dashBtn = document.getElementById('btn-dash');
        if (this.player.dashCooldown > 0) dashBtn.classList.add('cooldown');
        else dashBtn.classList.remove('cooldown');
    }

    render() {
        const ctx = this.ctx;
        ctx.clearRect(0, 0, this.width, this.height);

        // Ground
        drawGround(ctx, this.map.theme, this.map.bounds, this.camera);

        // Pickups (under everything else)
        for (const p of this.pickups) p.draw(ctx, this.camera);

        // Decor (in proper order with entities)
        // Sort: walls, decor and entities by Y for pseudo 3D
        const sortable = [];
        for (const w of this.map.walls) sortable.push({ y: w.y + w.h, kind: 'wall', data: w });
        for (const d of this.map.decor) sortable.push({ y: d.y, kind: 'decor', data: d });
        for (const e of this.enemies) sortable.push({ y: e.y, kind: 'enemy', data: e });
        sortable.push({ y: this.player.y, kind: 'player', data: this.player });
        sortable.sort((a, b) => a.y - b.y);

        for (const item of sortable) {
            if (item.kind === 'wall') {
                drawWalls(ctx, [item.data], this.map.theme, this.camera);
            } else if (item.kind === 'decor') {
                drawDecor(ctx, [item.data], this.map.theme, this.camera);
            } else if (item.kind === 'enemy') {
                item.data.draw(ctx, this.camera);
            } else if (item.kind === 'player') {
                item.data.draw(ctx, this.camera);
            }
        }

        // Projectiles (above)
        for (const p of this.projectiles) p.draw(ctx, this.camera);

        // Particles
        for (const p of this.particles) {
            const alpha = Math.max(0, p.life / p.maxLife);
            ctx.globalAlpha = alpha;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x - this.camera.x, p.y - this.camera.y, p.size, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1;

        // Float texts
        for (const t of this.floatTexts) {
            ctx.globalAlpha = Math.max(0, t.life / 0.6);
            ctx.fillStyle = t.color;
            ctx.font = 'bold 14px sans-serif';
            ctx.textAlign = 'center';
            ctx.strokeStyle = 'rgba(0, 0, 0, 0.6)';
            ctx.lineWidth = 3;
            ctx.strokeText(t.text, t.x - this.camera.x, t.y - this.camera.y);
            ctx.fillText(t.text, t.x - this.camera.x, t.y - this.camera.y);
        }
        ctx.globalAlpha = 1;

        // Theme tint overlay
        if (this.map.theme.tint) {
            ctx.fillStyle = this.map.theme.tint;
            ctx.globalAlpha = 0.07;
            ctx.fillRect(0, 0, this.width, this.height);
            ctx.globalAlpha = 1;
        }
    }

    pause() {
        this.paused = true;
        UI.showPause();
    }

    resume() {
        this.paused = false;
        UI.hidePause();
        this.lastTime = performance.now();
    }

    quit() {
        this.running = false;
        UI.hidePause();
        UI.hideGameOver();
        UI.showScreen('menu');
    }

    endGame(victory) {
        this.running = false;
        const data = Storage.get();
        const rewards = [];
        if (this.score > data.highScore) {
            Storage.update({ highScore: this.score });
            rewards.push(`🏆 Nytt highscore: ${this.score}!`);
        }
        if (this.wave > data.bestWave) {
            Storage.update({ bestWave: this.wave });
            rewards.push(`📈 Bästa våg: ${this.wave}!`);
        }
        Storage.update({ totalKills: data.totalKills + this.totalKills });

        UI.showGameOver({
            score: this.score,
            coins: this.sessionCoins,
            wave: this.wave,
            victory
        }, rewards);
    }
}

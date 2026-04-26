// Enemy types and AI
const EnemyTypes = {
    grunt: {
        id: 'grunt', name: 'Grunt',
        hp: 30, speed: 95, damage: 10, radius: 18,
        color: '#ff6b6b', xp: 5, coins: 1,
        ai: 'chase', attackRange: 28, attackCooldown: 0.8
    },
    runner: {
        id: 'runner', name: 'Runner',
        hp: 18, speed: 170, damage: 8, radius: 14,
        color: '#ffaa3c', xp: 7, coins: 2,
        ai: 'chase', attackRange: 24, attackCooldown: 0.6
    },
    tank: {
        id: 'tank', name: 'Tank',
        hp: 120, speed: 55, damage: 22, radius: 28,
        color: '#7e57c2', xp: 14, coins: 3,
        ai: 'chase', attackRange: 36, attackCooldown: 1.2
    },
    shooter: {
        id: 'shooter', name: 'Shooter',
        hp: 25, speed: 70, damage: 12, radius: 16,
        color: '#42a5f5', xp: 10, coins: 2,
        ai: 'ranged', attackRange: 320, attackCooldown: 1.4,
        projectileSpeed: 320, projectileDamage: 8
    },
    bomber: {
        id: 'bomber', name: 'Bomber',
        hp: 22, speed: 130, damage: 35, radius: 16,
        color: '#ffd23f', xp: 12, coins: 3,
        ai: 'kamikaze', attackRange: 35, attackCooldown: 0,
        explodesOnDeath: true, explosionRadius: 80
    },
    boss: {
        id: 'boss', name: 'Boss',
        hp: 600, speed: 80, damage: 28, radius: 42,
        color: '#e91e63', xp: 80, coins: 30,
        ai: 'boss', attackRange: 50, attackCooldown: 0.9,
        projectileSpeed: 380, projectileDamage: 14
    }
};

class Enemy {
    constructor(type, x, y, hpMul = 1, themeOverride = null) {
        const def = EnemyTypes[type];
        this.def = def;
        this.type = type;
        this.x = x;
        this.y = y;
        this.vx = 0;
        this.vy = 0;
        this.maxHp = def.hp * hpMul;
        this.hp = this.maxHp;
        this.radius = def.radius;
        this.speed = def.speed;
        this.damage = def.damage;
        this.color = themeOverride && themeOverride.tint ? themeOverride.tint : def.color;
        this.attackCooldown = 0;
        this.alive = true;
        this.flashTime = 0;
        this.bobPhase = Math.random() * Math.PI * 2;
        this.angle = 0;
        this.knockbackX = 0;
        this.knockbackY = 0;
        this.spawnTime = 0.6;
    }

    takeDamage(d, knockX = 0, knockY = 0) {
        this.hp -= d;
        this.flashTime = 0.12;
        this.knockbackX += knockX;
        this.knockbackY += knockY;
        if (this.hp <= 0) {
            this.alive = false;
        }
    }

    update(dt, player, walls, bounds, projectiles, game) {
        if (this.spawnTime > 0) {
            this.spawnTime -= dt;
            return;
        }
        if (this.flashTime > 0) this.flashTime -= dt;
        if (this.attackCooldown > 0) this.attackCooldown -= dt;
        this.bobPhase += dt * 6;

        const dx = player.x - this.x;
        const dy = player.y - this.y;
        const dist = Math.hypot(dx, dy);
        this.angle = Math.atan2(dy, dx);

        let mx = 0, my = 0;
        const def = this.def;

        if (def.ai === 'chase' || def.ai === 'kamikaze') {
            if (dist > 0) {
                mx = dx / dist;
                my = dy / dist;
            }
            if (dist < def.attackRange) {
                if (def.ai === 'kamikaze') {
                    // Explode
                    this.alive = false;
                    if (game) game.enemyExplosion(this.x, this.y, def.explosionRadius || 70, this.damage);
                    return;
                } else if (this.attackCooldown <= 0) {
                    player.takeDamage(this.damage);
                    this.attackCooldown = def.attackCooldown;
                }
            }
        } else if (def.ai === 'ranged') {
            // Maintain distance
            const ideal = 200;
            if (dist > ideal + 40) {
                mx = dx / dist;
                my = dy / dist;
            } else if (dist < ideal - 40) {
                mx = -dx / dist;
                my = -dy / dist;
            } else {
                // Strafe
                mx = -dy / dist * 0.5;
                my = dx / dist * 0.5;
            }
            if (dist < def.attackRange && this.attackCooldown <= 0) {
                this.attackCooldown = def.attackCooldown;
                const projWeapon = {
                    projectileSpeed: def.projectileSpeed,
                    spread: 0, range: 600, color: '#ff8888', size: 6,
                    bounces: 0
                };
                const proj = new Projectile(this.x, this.y, dx / dist, dy / dist, projWeapon, def.projectileDamage, 'enemy');
                projectiles.push(proj);
            }
        } else if (def.ai === 'boss') {
            // Mix of chase and ranged
            const ideal = 180;
            if (dist > ideal + 30) {
                mx = dx / dist;
                my = dy / dist;
            } else if (dist < ideal - 30) {
                mx = -dx / dist * 0.6;
                my = -dy / dist * 0.6;
            } else {
                mx = -dy / dist * 0.7;
                my = dx / dist * 0.7;
            }
            if (this.attackCooldown <= 0) {
                this.attackCooldown = def.attackCooldown;
                const projWeapon = {
                    projectileSpeed: def.projectileSpeed,
                    spread: 0, range: 700, color: '#ff4081', size: 7,
                    bounces: 0
                };
                // Triple shot
                for (let i = -1; i <= 1; i++) {
                    const baseAngle = Math.atan2(dy, dx);
                    const a = baseAngle + i * 0.25;
                    const proj = new Projectile(this.x, this.y, Math.cos(a), Math.sin(a), projWeapon, def.projectileDamage, 'enemy');
                    projectiles.push(proj);
                }
            }
        }

        // Apply knockback
        const newX = this.x + (mx * this.speed + this.knockbackX) * dt;
        const newY = this.y + (my * this.speed + this.knockbackY) * dt;
        this.knockbackX *= Math.pow(0.001, dt);
        this.knockbackY *= Math.pow(0.001, dt);

        if (!this.collidesAt(newX, this.y, walls)) this.x = newX;
        if (!this.collidesAt(this.x, newY, walls)) this.y = newY;

        if (bounds) {
            this.x = Math.max(bounds.x + this.radius, Math.min(bounds.x + bounds.w - this.radius, this.x));
            this.y = Math.max(bounds.y + this.radius, Math.min(bounds.y + bounds.h - this.radius, this.y));
        }
    }

    collidesAt(x, y, walls) {
        if (!walls) return false;
        for (const w of walls) {
            const cx = Math.max(w.x, Math.min(x, w.x + w.w));
            const cy = Math.max(w.y, Math.min(y, w.y + w.h));
            const dx = x - cx;
            const dy = y - cy;
            if (dx * dx + dy * dy < this.radius * this.radius) return true;
        }
        return false;
    }

    draw(ctx, camera) {
        const sx = this.x - camera.x;
        const sy = this.y - camera.y;
        const r = this.radius;
        const bob = Math.sin(this.bobPhase) * 1.2;

        // Spawn fade-in
        const alpha = this.spawnTime > 0 ? Math.max(0, 1 - this.spawnTime / 0.6) : 1;
        ctx.globalAlpha = alpha;

        // Shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.beginPath();
        ctx.ellipse(sx, sy + r * 0.85, r, r * 0.32, 0, 0, Math.PI * 2);
        ctx.fill();

        // Body
        const baseColor = this.flashTime > 0 ? '#fff' : this.color;
        const grad = ctx.createRadialGradient(sx - r * 0.3, sy + bob - r * 0.4, r * 0.1, sx, sy + bob, r);
        grad.addColorStop(0, lighten(baseColor, 0.3));
        grad.addColorStop(0.7, baseColor);
        grad.addColorStop(1, darken(baseColor, 0.35));
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(sx, sy + bob, r, 0, Math.PI * 2);
        ctx.fill();

        // Type-specific details
        if (this.type === 'tank') {
            // Spikes
            ctx.fillStyle = darken(baseColor, 0.5);
            for (let i = 0; i < 8; i++) {
                const a = i * Math.PI / 4 + this.bobPhase * 0.1;
                const x1 = sx + Math.cos(a) * r * 0.95;
                const y1 = sy + bob + Math.sin(a) * r * 0.95;
                const x2 = sx + Math.cos(a) * r * 1.25;
                const y2 = sy + bob + Math.sin(a) * r * 1.25;
                ctx.beginPath();
                ctx.arc(x2, y2, r * 0.12, 0, Math.PI * 2);
                ctx.fill();
            }
        } else if (this.type === 'shooter') {
            // Eye in direction of player
            const ex = sx + Math.cos(this.angle) * r * 0.4;
            const ey = sy + bob + Math.sin(this.angle) * r * 0.4;
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(ex, ey, r * 0.35, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#000';
            ctx.beginPath();
            ctx.arc(ex + Math.cos(this.angle) * r * 0.15, ey + Math.sin(this.angle) * r * 0.15, r * 0.18, 0, Math.PI * 2);
            ctx.fill();
        } else if (this.type === 'bomber') {
            // Pulsing core
            const pulse = 0.5 + Math.sin(performance.now() / 100) * 0.5;
            ctx.fillStyle = `rgba(255, 50, 50, ${pulse})`;
            ctx.beginPath();
            ctx.arc(sx, sy + bob, r * 0.5, 0, Math.PI * 2);
            ctx.fill();
        } else if (this.type === 'boss') {
            // Crown
            ctx.fillStyle = '#ffd700';
            const cx = sx, cy = sy + bob - r * 0.95;
            ctx.beginPath();
            ctx.moveTo(cx - r * 0.4, cy);
            ctx.lineTo(cx - r * 0.3, cy - r * 0.4);
            ctx.lineTo(cx - r * 0.1, cy - r * 0.15);
            ctx.lineTo(cx, cy - r * 0.5);
            ctx.lineTo(cx + r * 0.1, cy - r * 0.15);
            ctx.lineTo(cx + r * 0.3, cy - r * 0.4);
            ctx.lineTo(cx + r * 0.4, cy);
            ctx.closePath();
            ctx.fill();

            // Boss eyes
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(sx - r * 0.3, sy + bob - r * 0.1, r * 0.18, 0, Math.PI * 2);
            ctx.arc(sx + r * 0.3, sy + bob - r * 0.1, r * 0.18, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#1a1a2e';
            const dx = Math.cos(this.angle) * r * 0.06;
            const dy = Math.sin(this.angle) * r * 0.06;
            ctx.beginPath();
            ctx.arc(sx - r * 0.3 + dx, sy + bob - r * 0.1 + dy, r * 0.09, 0, Math.PI * 2);
            ctx.arc(sx + r * 0.3 + dx, sy + bob - r * 0.1 + dy, r * 0.09, 0, Math.PI * 2);
            ctx.fill();
        } else {
            // Generic angry eyes
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(sx - r * 0.3, sy + bob - r * 0.15, r * 0.18, 0, Math.PI * 2);
            ctx.arc(sx + r * 0.3, sy + bob - r * 0.15, r * 0.18, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#1a1a2e';
            const dx = Math.cos(this.angle) * r * 0.06;
            const dy = Math.sin(this.angle) * r * 0.06;
            ctx.beginPath();
            ctx.arc(sx - r * 0.3 + dx, sy + bob - r * 0.15 + dy, r * 0.09, 0, Math.PI * 2);
            ctx.arc(sx + r * 0.3 + dx, sy + bob - r * 0.15 + dy, r * 0.09, 0, Math.PI * 2);
            ctx.fill();
        }

        // HP bar (for damaged enemies)
        if (this.hp < this.maxHp && this.hp > 0) {
            const barW = r * 2;
            const barH = 4;
            const bx = sx - barW / 2;
            const by = sy - r - 10;
            ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
            ctx.fillRect(bx, by, barW, barH);
            ctx.fillStyle = '#ff6b6b';
            ctx.fillRect(bx, by, barW * (this.hp / this.maxHp), barH);
        }

        ctx.globalAlpha = 1;
    }
}

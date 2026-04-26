// Weapon definitions and projectile system
const Weapons = (() => {
    const defs = {
        pistol: {
            id: 'pistol', name: 'Pistol', icon: '🔫',
            desc: 'Pålitlig startpistol med oändlig ammo.',
            damage: 18, fireRate: 0.32, projectileSpeed: 720,
            spread: 0.04, projectiles: 1, range: 600,
            color: '#ffe66d', size: 5, ammo: Infinity,
            sound: 'pop'
        },
        shotgun: {
            id: 'shotgun', name: 'Shotgun', icon: '💥',
            desc: 'Sprider 5 kulor i kort räckvidd. Brutalt på nära håll.',
            damage: 12, fireRate: 0.7, projectileSpeed: 640,
            spread: 0.45, projectiles: 5, range: 380,
            color: '#ff9a3c', size: 4, ammo: Infinity,
            sound: 'boom'
        },
        smg: {
            id: 'smg', name: 'Kpist', icon: '⚡',
            desc: 'Snabb eldhastighet, måttlig skada.',
            damage: 9, fireRate: 0.09, projectileSpeed: 780,
            spread: 0.12, projectiles: 1, range: 520,
            color: '#7ee0ff', size: 4, ammo: Infinity,
            sound: 'pop'
        },
        sniper: {
            id: 'sniper', name: 'Prickskytte', icon: '🎯',
            desc: 'Lång räckvidd. Massiv skada. Långsam.',
            damage: 80, fireRate: 1.3, projectileSpeed: 1400,
            spread: 0, projectiles: 1, range: 1500,
            color: '#ff3b3b', size: 6, ammo: Infinity,
            piercing: true,
            sound: 'crack'
        },
        rocket: {
            id: 'rocket', name: 'Raketgevär', icon: '🚀',
            desc: 'Exploderar vid kontakt. Skador i radie.',
            damage: 60, fireRate: 1.0, projectileSpeed: 460,
            spread: 0, projectiles: 1, range: 800,
            color: '#ff6b6b', size: 9, ammo: Infinity,
            explosive: true, explosionRadius: 90,
            sound: 'whoosh'
        },
        laser: {
            id: 'laser', name: 'Laser', icon: '✨',
            desc: 'Genomträngande stråle. Hög hastighet.',
            damage: 28, fireRate: 0.18, projectileSpeed: 1700,
            spread: 0.02, projectiles: 1, range: 900,
            color: '#c265ff', size: 5, ammo: Infinity,
            piercing: true,
            sound: 'zap'
        },
        triple: {
            id: 'triple', name: 'Trefald', icon: '🌟',
            desc: 'Skjuter tre kulor i en V-formation.',
            damage: 16, fireRate: 0.4, projectileSpeed: 700,
            spread: 0.18, projectiles: 3, range: 600,
            color: '#4ecdc4', size: 5, ammo: Infinity,
            sound: 'pop'
        },
        bouncer: {
            id: 'bouncer', name: 'Studskula', icon: '🎾',
            desc: 'Kulor som studsar mot väggar.',
            damage: 22, fireRate: 0.45, projectileSpeed: 600,
            spread: 0.05, projectiles: 1, range: 800,
            color: '#a8e6a3', size: 6, ammo: Infinity,
            bounces: 3,
            sound: 'pop'
        }
    };

    function get(id) {
        return defs[id] || defs.pistol;
    }

    function all() {
        return Object.values(defs);
    }

    return { defs, get, all };
})();

// Projectile class - handles bullet motion, collision, lifecycle
class Projectile {
    constructor(x, y, dx, dy, weapon, damage, owner = 'player') {
        this.x = x;
        this.y = y;
        this.startX = x;
        this.startY = y;
        const len = Math.sqrt(dx * dx + dy * dy) || 1;
        this.vx = (dx / len) * weapon.projectileSpeed;
        this.vy = (dy / len) * weapon.projectileSpeed;
        this.angle = Math.atan2(dy, dx);
        this.weapon = weapon;
        this.damage = damage;
        this.owner = owner;
        this.range = weapon.range;
        this.size = weapon.size;
        this.color = weapon.color;
        this.alive = true;
        this.piercing = !!weapon.piercing;
        this.explosive = !!weapon.explosive;
        this.bouncesLeft = weapon.bounces || 0;
        this.hitEnemies = new Set();
        this.trail = [];
    }

    update(dt, walls, bounds) {
        this.trail.push({ x: this.x, y: this.y });
        if (this.trail.length > 6) this.trail.shift();

        const newX = this.x + this.vx * dt;
        const newY = this.y + this.vy * dt;

        // Wall collision (with bouncing)
        if (walls && walls.length) {
            for (const w of walls) {
                if (newX > w.x && newX < w.x + w.w && newY > w.y && newY < w.y + w.h) {
                    if (this.bouncesLeft > 0) {
                        // Determine which side hit
                        const fromX = this.x;
                        const fromY = this.y;
                        const overlapX = Math.min(Math.abs(newX - w.x), Math.abs(newX - (w.x + w.w)));
                        const overlapY = Math.min(Math.abs(newY - w.y), Math.abs(newY - (w.y + w.h)));
                        if (overlapX < overlapY) {
                            this.vx = -this.vx;
                        } else {
                            this.vy = -this.vy;
                        }
                        this.bouncesLeft -= 1;
                        this.angle = Math.atan2(this.vy, this.vx);
                        return;
                    } else {
                        this.alive = false;
                        return;
                    }
                }
            }
        }

        this.x = newX;
        this.y = newY;

        // Out of bounds
        if (bounds) {
            if (this.x < bounds.x || this.x > bounds.x + bounds.w ||
                this.y < bounds.y || this.y > bounds.y + bounds.h) {
                this.alive = false;
                return;
            }
        }

        // Range exhausted
        const traveled = Math.hypot(this.x - this.startX, this.y - this.startY);
        if (traveled > this.range) {
            this.alive = false;
        }
    }

    draw(ctx, camera) {
        const sx = this.x - camera.x;
        const sy = this.y - camera.y;

        // Trail
        ctx.strokeStyle = this.color;
        ctx.lineWidth = this.size * 0.6;
        ctx.lineCap = 'round';
        ctx.globalAlpha = 0.4;
        ctx.beginPath();
        for (let i = 0; i < this.trail.length; i++) {
            const t = this.trail[i];
            const tx = t.x - camera.x;
            const ty = t.y - camera.y;
            if (i === 0) ctx.moveTo(tx, ty);
            else ctx.lineTo(tx, ty);
        }
        ctx.lineTo(sx, sy);
        ctx.stroke();
        ctx.globalAlpha = 1;

        // Body with glow
        ctx.shadowColor = this.color;
        ctx.shadowBlur = 12;
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(sx, sy, this.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Inner highlight
        ctx.fillStyle = '#fff';
        ctx.globalAlpha = 0.6;
        ctx.beginPath();
        ctx.arc(sx - this.size * 0.25, sy - this.size * 0.25, this.size * 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
    }
}

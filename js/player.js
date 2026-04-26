// Player blob - movement, shooting, rendering
class Player {
    constructor(x, y, design) {
        this.x = x;
        this.y = y;
        this.vx = 0;
        this.vy = 0;
        this.radius = 22;
        this.speed = 220;
        this.maxHp = 100;
        this.hp = 100;
        this.design = design;
        this.facing = 0; // angle
        this.aimAngle = 0;
        this.weapon = null;
        this.fireCooldown = 0;
        this.invincible = 0;
        this.dashCooldown = 0;
        this.dashTime = 0;
        this.dashDir = { x: 0, y: 0 };
        this.bobPhase = 0;
        this.squash = 1;
        this.flashTime = 0;
        this.powerups = {
            damageBoost: 0, speedBoost: 0, shield: 0, multiShot: 0
        };
    }

    setWeapon(weaponId) {
        this.weapon = Weapons.get(weaponId);
        this.fireCooldown = 0;
    }

    takeDamage(d) {
        if (this.invincible > 0) return false;
        if (this.powerups.shield > 0) {
            this.powerups.shield = 0;
            this.invincible = 0.5;
            return false;
        }
        this.hp -= d;
        this.invincible = 0.4;
        this.flashTime = 0.2;
        if (this.hp < 0) this.hp = 0;
        return true;
    }

    heal(amount) {
        this.hp = Math.min(this.maxHp, this.hp + amount);
    }

    update(dt, input, walls, bounds, projectiles, game) {
        // Decay timers
        if (this.invincible > 0) this.invincible -= dt;
        if (this.fireCooldown > 0) this.fireCooldown -= dt;
        if (this.dashCooldown > 0) this.dashCooldown -= dt;
        if (this.dashTime > 0) this.dashTime -= dt;
        if (this.flashTime > 0) this.flashTime -= dt;
        for (const k in this.powerups) {
            if (this.powerups[k] > 0) this.powerups[k] -= dt;
        }

        // Movement
        const speedBoost = this.powerups.speedBoost > 0 ? 1.5 : 1;
        let speed = this.speed * speedBoost;

        let mx = input.moveX;
        let my = input.moveY;

        // Dash
        if (this.dashTime > 0) {
            speed = this.speed * 3.5;
            mx = this.dashDir.x;
            my = this.dashDir.y;
        } else if (Input.consumeDash() && this.dashCooldown <= 0) {
            const dx = input.moveX || Math.cos(this.facing);
            const dy = input.moveY || Math.sin(this.facing);
            const len = Math.hypot(dx, dy) || 1;
            this.dashDir.x = dx / len;
            this.dashDir.y = dy / len;
            this.dashTime = 0.18;
            this.dashCooldown = 1.4;
            this.invincible = Math.max(this.invincible, 0.18);
        }

        const newX = this.x + mx * speed * dt;
        const newY = this.y + my * speed * dt;

        // Dashing lets us vault through small walls (parkour feel)
        const ignoreWalls = this.dashTime > 0;
        if (ignoreWalls || !this.collidesAt(newX, this.y, walls)) {
            this.x = newX;
        }
        if (ignoreWalls || !this.collidesAt(this.x, newY, walls)) {
            this.y = newY;
        }
        // After dash, if we ended up inside a wall, push out
        if (this.dashTime <= 0 && this.collidesAt(this.x, this.y, walls)) {
            this.pushOutOfWalls(walls);
        }

        // Stay in bounds
        this.x = Math.max(bounds.x + this.radius, Math.min(bounds.x + bounds.w - this.radius, this.x));
        this.y = Math.max(bounds.y + this.radius, Math.min(bounds.y + bounds.h - this.radius, this.y));

        // Facing
        if (mx || my) {
            this.facing = Math.atan2(my, mx);
            this.bobPhase += dt * 8;
        }

        // Aim + fire
        if (input.aimActive) {
            this.aimAngle = Math.atan2(input.aimY, input.aimX);
            this.tryFire(projectiles, game);
        } else {
            // If no aim input, default aim follows facing
            this.aimAngle = this.facing;
        }

        // Squash recovery (visual)
        this.squash += (1 - this.squash) * Math.min(1, dt * 10);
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

    pushOutOfWalls(walls) {
        for (const w of walls) {
            const cx = Math.max(w.x, Math.min(this.x, w.x + w.w));
            const cy = Math.max(w.y, Math.min(this.y, w.y + w.h));
            const dx = this.x - cx;
            const dy = this.y - cy;
            const d2 = dx * dx + dy * dy;
            if (d2 < this.radius * this.radius && d2 > 0) {
                const d = Math.sqrt(d2);
                const overlap = this.radius - d;
                this.x += (dx / d) * overlap;
                this.y += (dy / d) * overlap;
            } else if (d2 === 0) {
                // Player center inside wall - push toward nearest edge
                const left = this.x - w.x;
                const right = w.x + w.w - this.x;
                const top = this.y - w.y;
                const bottom = w.y + w.h - this.y;
                const min = Math.min(left, right, top, bottom);
                if (min === left) this.x = w.x - this.radius;
                else if (min === right) this.x = w.x + w.w + this.radius;
                else if (min === top) this.y = w.y - this.radius;
                else this.y = w.y + w.h + this.radius;
            }
        }
    }

    tryFire(projectiles, game) {
        if (!this.weapon || this.fireCooldown > 0) return;
        const w = this.weapon;
        const damageMul = this.powerups.damageBoost > 0 ? 1.7 : 1;
        const multiShot = this.powerups.multiShot > 0;
        const baseAngle = this.aimAngle;
        const muzzleX = this.x + Math.cos(baseAngle) * (this.radius + 4);
        const muzzleY = this.y + Math.sin(baseAngle) * (this.radius + 4);

        const totalProjectiles = w.projectiles + (multiShot ? 2 : 0);
        for (let i = 0; i < totalProjectiles; i++) {
            let angle;
            if (totalProjectiles === 1) {
                angle = baseAngle + (Math.random() - 0.5) * w.spread;
            } else {
                const t = (i / (totalProjectiles - 1)) - 0.5;
                angle = baseAngle + t * w.spread * 2 + (Math.random() - 0.5) * w.spread * 0.3;
            }
            const dx = Math.cos(angle);
            const dy = Math.sin(angle);
            const proj = new Projectile(muzzleX, muzzleY, dx, dy, w, w.damage * damageMul, 'player');
            projectiles.push(proj);
        }

        this.fireCooldown = w.fireRate;
        this.squash = 0.85;
        if (game && game.cameraShake !== undefined) {
            game.cameraShake = Math.max(game.cameraShake, w.fireRate * 0.7);
        }
    }

    draw(ctx, camera) {
        const sx = this.x - camera.x;
        const sy = this.y - camera.y;
        const r = this.radius;
        const bob = Math.sin(this.bobPhase) * 1.5;
        const sq = this.squash;

        // Shadow (3D feel)
        ctx.save();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.beginPath();
        ctx.ellipse(sx, sy + r * 0.85, r * 1.05, r * 0.35, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Shield aura
        if (this.powerups.shield > 0) {
            ctx.strokeStyle = `rgba(120, 200, 255, ${0.6 + Math.sin(performance.now() / 100) * 0.2})`;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(sx, sy + bob, r + 6, 0, Math.PI * 2);
            ctx.stroke();
        }

        // Body color (flash white when hit)
        const baseColor = this.flashTime > 0 ? '#ffffff' : this.design.color;

        ctx.save();
        ctx.translate(sx, sy + bob);
        ctx.scale(sq, 2 - sq);

        // Body with gradient for 3d feel
        const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.4, r * 0.1, 0, 0, r);
        grad.addColorStop(0, lighten(baseColor, 0.35));
        grad.addColorStop(0.6, baseColor);
        grad.addColorStop(1, darken(baseColor, 0.3));
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();

        // Pattern
        drawPattern(ctx, this.design.pattern, r, baseColor);

        // Eyes (rotated to facing)
        drawEyes(ctx, this.design.eyes, r, this.aimAngle);

        // Highlight
        ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.beginPath();
        ctx.ellipse(-r * 0.35, -r * 0.5, r * 0.4, r * 0.2, -0.4, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();

        // Weapon (rendered as small line/barrel)
        if (this.weapon) {
            const wx = sx + Math.cos(this.aimAngle) * r * 0.7;
            const wy = sy + bob + Math.sin(this.aimAngle) * r * 0.7;
            ctx.save();
            ctx.translate(wx, wy);
            ctx.rotate(this.aimAngle);
            ctx.fillStyle = '#3b3b48';
            ctx.fillRect(0, -3, 18, 6);
            ctx.fillStyle = this.weapon.color;
            ctx.fillRect(15, -2, 4, 4);
            ctx.restore();
        }

        // Aim indicator (when actively aiming)
        if (this.weapon && Input.state.aimActive) {
            ctx.save();
            ctx.translate(sx, sy + bob);
            ctx.rotate(this.aimAngle);
            ctx.strokeStyle = `rgba(255, 230, 109, 0.18)`;
            ctx.lineWidth = 2;
            ctx.setLineDash([4, 6]);
            ctx.beginPath();
            ctx.moveTo(r + 4, 0);
            ctx.lineTo(r + 80, 0);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();
        }
    }
}

function lighten(hex, amount) {
    const c = hexToRgb(hex);
    const r = Math.min(255, c.r + 255 * amount);
    const g = Math.min(255, c.g + 255 * amount);
    const b = Math.min(255, c.b + 255 * amount);
    return `rgb(${r|0},${g|0},${b|0})`;
}

function darken(hex, amount) {
    const c = hexToRgb(hex);
    const r = Math.max(0, c.r - 255 * amount);
    const g = Math.max(0, c.g - 255 * amount);
    const b = Math.max(0, c.b - 255 * amount);
    return `rgb(${r|0},${g|0},${b|0})`;
}

function hexToRgb(hex) {
    if (hex.startsWith('rgb')) {
        const m = hex.match(/(\d+),\s*(\d+),\s*(\d+)/);
        return { r: +m[1], g: +m[2], b: +m[3] };
    }
    let h = hex.replace('#', '');
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    const num = parseInt(h, 16);
    return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function drawEyes(ctx, type, r, angle) {
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const eyeOffsetX = r * 0.3;
    const eyeOffsetY = -r * 0.15;
    const eyeR = r * 0.18;
    const pupilR = r * 0.09;
    const lookOffset = r * 0.05;

    if (type === 'cyclops') {
        // Single big eye
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(0, eyeOffsetY, r * 0.32, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1a1a2e';
        ctx.beginPath();
        ctx.arc(dx * lookOffset * 1.3, eyeOffsetY + dy * lookOffset * 1.3, r * 0.16, 0, Math.PI * 2);
        ctx.fill();
        return;
    }

    if (type === 'angry') {
        // Slanted eyes
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.ellipse(-eyeOffsetX, eyeOffsetY, eyeR * 1.1, eyeR * 0.8, 0.3, 0, Math.PI * 2);
        ctx.ellipse(eyeOffsetX, eyeOffsetY, eyeR * 1.1, eyeR * 0.8, -0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1a1a2e';
        ctx.beginPath();
        ctx.arc(-eyeOffsetX + dx * lookOffset, eyeOffsetY + dy * lookOffset, pupilR, 0, Math.PI * 2);
        ctx.arc(eyeOffsetX + dx * lookOffset, eyeOffsetY + dy * lookOffset, pupilR, 0, Math.PI * 2);
        ctx.fill();
        // Brows
        ctx.strokeStyle = '#1a1a2e';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-eyeOffsetX - eyeR, eyeOffsetY - eyeR * 1.4);
        ctx.lineTo(-eyeOffsetX + eyeR, eyeOffsetY - eyeR * 0.6);
        ctx.moveTo(eyeOffsetX + eyeR, eyeOffsetY - eyeR * 1.4);
        ctx.lineTo(eyeOffsetX - eyeR, eyeOffsetY - eyeR * 0.6);
        ctx.stroke();
        return;
    }

    if (type === 'happy') {
        ctx.strokeStyle = '#1a1a2e';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(-eyeOffsetX, eyeOffsetY, eyeR, Math.PI * 0.2, Math.PI * 0.8, true);
        ctx.arc(eyeOffsetX, eyeOffsetY, eyeR, Math.PI * 0.2, Math.PI * 0.8, true);
        ctx.stroke();
        return;
    }

    if (type === 'star') {
        for (const sx of [-eyeOffsetX, eyeOffsetX]) {
            ctx.fillStyle = '#ffe66d';
            drawStar(ctx, sx, eyeOffsetY, 5, eyeR * 1.2, eyeR * 0.55);
        }
        return;
    }

    // Default 'normal'
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(-eyeOffsetX, eyeOffsetY, eyeR, 0, Math.PI * 2);
    ctx.arc(eyeOffsetX, eyeOffsetY, eyeR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1a2e';
    ctx.beginPath();
    ctx.arc(-eyeOffsetX + dx * lookOffset, eyeOffsetY + dy * lookOffset, pupilR, 0, Math.PI * 2);
    ctx.arc(eyeOffsetX + dx * lookOffset, eyeOffsetY + dy * lookOffset, pupilR, 0, Math.PI * 2);
    ctx.fill();
}

function drawStar(ctx, cx, cy, spikes, outerR, innerR) {
    let rot = -Math.PI / 2;
    const step = Math.PI / spikes;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
    for (let i = 0; i < spikes; i++) {
        rot += step;
        ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
        rot += step;
        ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
    }
    ctx.closePath();
    ctx.fill();
}

function drawPattern(ctx, type, r, baseColor) {
    if (type === 'spots') {
        ctx.fillStyle = darken(baseColor, 0.3);
        ctx.beginPath();
        ctx.arc(-r * 0.5, r * 0.3, r * 0.15, 0, Math.PI * 2);
        ctx.arc(r * 0.5, r * 0.4, r * 0.18, 0, Math.PI * 2);
        ctx.arc(-r * 0.1, r * 0.6, r * 0.12, 0, Math.PI * 2);
        ctx.fill();
    } else if (type === 'stripes') {
        ctx.strokeStyle = darken(baseColor, 0.35);
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-r * 0.7, -r * 0.2);
        ctx.lineTo(r * 0.7, -r * 0.2);
        ctx.moveTo(-r * 0.7, r * 0.2);
        ctx.lineTo(r * 0.7, r * 0.2);
        ctx.moveTo(-r * 0.5, r * 0.55);
        ctx.lineTo(r * 0.5, r * 0.55);
        ctx.stroke();
    } else if (type === 'glow') {
        const grad = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.1);
        grad.addColorStop(0, 'rgba(255,255,255,0)');
        grad.addColorStop(1, lighten(baseColor, 0.5));
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
    } else if (type === 'heart') {
        ctx.fillStyle = '#ff6b9d';
        ctx.beginPath();
        const hx = 0, hy = r * 0.3, hr = r * 0.18;
        ctx.moveTo(hx, hy + hr);
        ctx.bezierCurveTo(hx - hr * 2, hy - hr * 0.5, hx - hr * 0.5, hy - hr * 1.5, hx, hy - hr * 0.3);
        ctx.bezierCurveTo(hx + hr * 0.5, hy - hr * 1.5, hx + hr * 2, hy - hr * 0.5, hx, hy + hr);
        ctx.fill();
    }
}

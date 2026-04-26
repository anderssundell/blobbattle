// Power-ups and pickups
const PowerupTypes = {
    health: { id: 'health', name: 'Health', icon: '❤', color: '#ff5b8a' },
    speed: { id: 'speed', name: 'Speed', icon: '⚡', color: '#ffd23f', duration: 8 },
    damage: { id: 'damage', name: 'Damage', icon: '⚔', color: '#ff6b6b', duration: 8 },
    shield: { id: 'shield', name: 'Shield', icon: '🛡', color: '#7ec0ee' },
    multishot: { id: 'multishot', name: 'Multishot', icon: '✦', color: '#c265ff', duration: 8 },
    coin: { id: 'coin', name: 'Coin', icon: '◉', color: '#ffd700' }
};

class Pickup {
    constructor(x, y, type, payload = null) {
        this.x = x;
        this.y = y;
        this.type = type;
        this.payload = payload; // for weapons: { weaponId }
        this.radius = 16;
        this.bobPhase = Math.random() * Math.PI * 2;
        this.alive = true;
        this.life = 30;
        this.def = type === 'weapon' ? null : PowerupTypes[type];
    }

    update(dt, player) {
        this.bobPhase += dt * 3;
        this.life -= dt;
        if (this.life < 0) this.alive = false;
        const dx = player.x - this.x;
        const dy = player.y - this.y;
        const d = Math.hypot(dx, dy);
        if (d < this.radius + player.radius) {
            this.collect(player);
            this.alive = false;
        } else if (d < 80) {
            // Magnet effect
            this.x += (dx / d) * 200 * dt;
            this.y += (dy / d) * 200 * dt;
        }
    }

    collect(player) {
        if (this.type === 'weapon') {
            const wId = this.payload.weaponId;
            const newlyUnlocked = Storage.unlockWeapon(wId);
            player.setWeapon(wId);
            if (game.showMessage) game.showMessage(`${Weapons.get(wId).name} ${newlyUnlocked ? 'UPPLÅST!' : 'plockad'}`, '#ffe66d', 1.5);
        } else if (this.type === 'health') {
            player.heal(40);
            if (game.showMessage) game.showMessage('+40 HP', '#ff5b8a', 0.8);
        } else if (this.type === 'shield') {
            player.powerups.shield = 999;
            if (game.showMessage) game.showMessage('Shield!', '#7ec0ee', 0.8);
        } else if (this.type === 'speed') {
            player.powerups.speedBoost = PowerupTypes.speed.duration;
            if (game.showMessage) game.showMessage('Speed boost!', '#ffd23f', 0.8);
        } else if (this.type === 'damage') {
            player.powerups.damageBoost = PowerupTypes.damage.duration;
            if (game.showMessage) game.showMessage('Damage boost!', '#ff6b6b', 0.8);
        } else if (this.type === 'multishot') {
            player.powerups.multiShot = PowerupTypes.multishot.duration;
            if (game.showMessage) game.showMessage('Multishot!', '#c265ff', 0.8);
        } else if (this.type === 'coin') {
            const value = (this.payload && this.payload.value) || 1;
            Storage.addCoins(value);
            if (game) game.sessionCoins = (game.sessionCoins || 0) + value;
        }
    }

    draw(ctx, camera) {
        const sx = this.x - camera.x;
        const sy = this.y - camera.y;
        const bob = Math.sin(this.bobPhase) * 4;
        const r = this.radius;

        const fading = this.life < 5;
        const alpha = fading ? (Math.sin(this.life * 8) * 0.3 + 0.7) : 1;
        ctx.globalAlpha = alpha;

        // Shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
        ctx.beginPath();
        ctx.ellipse(sx, sy + r * 0.6, r * 0.7, r * 0.25, 0, 0, Math.PI * 2);
        ctx.fill();

        if (this.type === 'weapon') {
            const w = Weapons.get(this.payload.weaponId);
            // Pedestal
            ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
            ctx.beginPath();
            ctx.arc(sx, sy + bob, r + 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = w.color;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(sx, sy + bob, r + 6, 0, Math.PI * 2);
            ctx.stroke();
            ctx.font = `bold ${r * 1.4}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = '#fff';
            ctx.fillText(w.icon, sx, sy + bob);
        } else {
            const d = this.def;
            // Glow
            ctx.shadowColor = d.color;
            ctx.shadowBlur = 18;
            ctx.fillStyle = d.color;
            ctx.beginPath();
            ctx.arc(sx, sy + bob, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
            // Inner
            ctx.fillStyle = '#fff';
            ctx.font = `bold ${r * 1.1}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(d.icon, sx, sy + bob);
        }

        ctx.globalAlpha = 1;
    }
}

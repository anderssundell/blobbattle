// Map definitions: themed arenas with walls, obstacles, decor
const Maps = (() => {
    const W = 1600, H = 1200;

    function makeWalls(layout) {
        return layout.map(([x, y, w, h]) => ({ x, y, w, h }));
    }

    const defs = {
        forest: {
            id: 'forest', name: 'Skogen', desc: 'Lummig skogsglänta med trädstubbar och stenar.',
            theme: {
                ground: '#2d4a2b',
                groundAccent: '#3a5d36',
                wall: '#5d3a20',
                wallAccent: '#7a4f2c',
                deco: '#264a26',
                particle: '#88cc77',
                tint: null
            },
            bounds: { x: 0, y: 0, w: W, h: H },
            walls: makeWalls([
                [200, 200, 120, 60],
                [400, 500, 180, 80],
                [900, 250, 100, 100],
                [1200, 600, 80, 200],
                [300, 850, 200, 80],
                [800, 900, 100, 100],
                [1100, 100, 80, 80],
                [600, 700, 80, 80]
            ]),
            decor: [
                { type: 'tree', x: 150, y: 150 },
                { type: 'tree', x: 1450, y: 200 },
                { type: 'tree', x: 100, y: 1000 },
                { type: 'tree', x: 1500, y: 1100 },
                { type: 'tree', x: 700, y: 100 },
                { type: 'tree', x: 800, y: 1150 },
                { type: 'bush', x: 350, y: 350 },
                { type: 'bush', x: 1300, y: 800 },
                { type: 'bush', x: 600, y: 1000 },
                { type: 'bush', x: 1000, y: 500 }
            ],
            enemyTypes: ['grunt', 'runner'],
            difficulty: 1
        },
        desert: {
            id: 'desert', name: 'Öknen', desc: 'Heta sanddyner med ruiner och kaktusar.',
            theme: {
                ground: '#c9a96a',
                groundAccent: '#b8964e',
                wall: '#8b6038',
                wallAccent: '#a67849',
                deco: '#9a7038',
                particle: '#e8d090',
                tint: null
            },
            bounds: { x: 0, y: 0, w: W, h: H },
            walls: makeWalls([
                [150, 150, 200, 60],
                [800, 200, 60, 200],
                [1300, 400, 200, 60],
                [200, 700, 60, 250],
                [600, 600, 250, 60],
                [1000, 800, 60, 200],
                [1300, 1000, 200, 60],
                [500, 1000, 150, 60]
            ]),
            decor: [
                { type: 'cactus', x: 400, y: 400 },
                { type: 'cactus', x: 1100, y: 300 },
                { type: 'cactus', x: 250, y: 1100 },
                { type: 'cactus', x: 1400, y: 800 },
                { type: 'rock', x: 700, y: 900 },
                { type: 'rock', x: 1200, y: 200 },
                { type: 'rock', x: 350, y: 550 }
            ],
            enemyTypes: ['grunt', 'shooter', 'runner'],
            difficulty: 1.2
        },
        ice: {
            id: 'ice', name: 'Frostvidden', desc: 'Iskall arena med frusna pelare. Halt!',
            theme: {
                ground: '#5a8caa',
                groundAccent: '#6da2c0',
                wall: '#a8d8e8',
                wallAccent: '#d4ecf2',
                deco: '#80b6cf',
                particle: '#ffffff',
                slippery: true,
                tint: '#88bbe8'
            },
            bounds: { x: 0, y: 0, w: W, h: H },
            walls: makeWalls([
                [300, 300, 100, 100],
                [1200, 300, 100, 100],
                [300, 800, 100, 100],
                [1200, 800, 100, 100],
                [700, 100, 200, 80],
                [700, 1020, 200, 80],
                [100, 550, 80, 200],
                [1420, 550, 80, 200],
                [750, 550, 100, 100]
            ]),
            decor: [
                { type: 'ice', x: 500, y: 500 },
                { type: 'ice', x: 1100, y: 400 },
                { type: 'ice', x: 400, y: 1000 },
                { type: 'ice', x: 1300, y: 1100 }
            ],
            enemyTypes: ['runner', 'shooter', 'tank'],
            difficulty: 1.4
        },
        lava: {
            id: 'lava', name: 'Lavakratern', desc: 'Lavafall och svart sten. Het strid.',
            theme: {
                ground: '#3a1a1a',
                groundAccent: '#4d1f1f',
                wall: '#1a0808',
                wallAccent: '#2d0d0d',
                deco: '#ff4500',
                particle: '#ff7733',
                tint: '#ff6644'
            },
            bounds: { x: 0, y: 0, w: W, h: H },
            walls: makeWalls([
                [200, 200, 100, 80],
                [1300, 200, 100, 80],
                [200, 920, 100, 80],
                [1300, 920, 100, 80],
                [600, 400, 400, 40],
                [600, 760, 400, 40],
                [400, 550, 40, 100],
                [1160, 550, 40, 100],
                [780, 580, 40, 40]
            ]),
            decor: [
                { type: 'lava', x: 400, y: 800 },
                { type: 'lava', x: 1200, y: 400 },
                { type: 'lava', x: 800, y: 200 },
                { type: 'lava', x: 800, y: 1000 },
                { type: 'rock', x: 200, y: 600 },
                { type: 'rock', x: 1400, y: 600 }
            ],
            enemyTypes: ['grunt', 'tank', 'bomber', 'shooter'],
            difficulty: 1.7
        },
        city: {
            id: 'city', name: 'Stadens tak', desc: 'Tak och hopp. Parkour till max.',
            theme: {
                ground: '#3e3e52',
                groundAccent: '#4a4a60',
                wall: '#2a2a3a',
                wallAccent: '#3a3a4a',
                deco: '#5a5a70',
                particle: '#aaaacc',
                tint: null
            },
            bounds: { x: 0, y: 0, w: W, h: H },
            walls: makeWalls([
                [100, 100, 60, 600],
                [1440, 100, 60, 600],
                [100, 1040, 60, 60],
                [1440, 1040, 60, 60],
                [400, 350, 60, 150],
                [600, 200, 60, 200],
                [900, 250, 60, 250],
                [1200, 300, 60, 200],
                [350, 700, 250, 60],
                [800, 800, 60, 200],
                [1100, 850, 250, 60],
                [200, 950, 200, 60],
                [600, 950, 100, 100]
            ]),
            decor: [
                { type: 'antenna', x: 300, y: 300 },
                { type: 'antenna', x: 1300, y: 400 },
                { type: 'antenna', x: 700, y: 1000 },
                { type: 'crate', x: 500, y: 600 },
                { type: 'crate', x: 1000, y: 1100 }
            ],
            enemyTypes: ['runner', 'shooter', 'grunt', 'bomber'],
            difficulty: 2
        }
    };

    function get(id) { return defs[id]; }
    function all() { return Object.values(defs); }

    return { defs, get, all };
})();

function drawDecor(ctx, decor, theme, camera) {
    for (const d of decor) {
        const sx = d.x - camera.x;
        const sy = d.y - camera.y;
        if (sx < -100 || sx > ctx.canvas.width + 100 || sy < -100 || sy > ctx.canvas.height + 100) continue;
        if (d.type === 'tree') {
            // Shadow
            ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
            ctx.beginPath();
            ctx.ellipse(sx + 8, sy + 30, 32, 12, 0, 0, Math.PI * 2);
            ctx.fill();
            // Trunk
            ctx.fillStyle = '#5a3920';
            ctx.fillRect(sx - 6, sy + 8, 12, 24);
            // Foliage
            const grad = ctx.createRadialGradient(sx - 8, sy - 8, 4, sx, sy, 30);
            grad.addColorStop(0, '#5a8c4a');
            grad.addColorStop(1, '#264a26');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(sx, sy, 28, 0, Math.PI * 2);
            ctx.fill();
        } else if (d.type === 'bush') {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
            ctx.beginPath();
            ctx.ellipse(sx + 4, sy + 14, 18, 6, 0, 0, Math.PI * 2);
            ctx.fill();
            const grad = ctx.createRadialGradient(sx - 4, sy - 4, 2, sx, sy, 18);
            grad.addColorStop(0, '#4a7a3a');
            grad.addColorStop(1, '#2a4a20');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(sx, sy, 16, 0, Math.PI * 2);
            ctx.fill();
        } else if (d.type === 'cactus') {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
            ctx.beginPath();
            ctx.ellipse(sx + 6, sy + 28, 18, 6, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#3a7a3a';
            ctx.fillRect(sx - 8, sy - 18, 16, 42);
            ctx.fillRect(sx - 18, sy - 4, 10, 16);
            ctx.fillRect(sx + 8, sy - 8, 10, 18);
        } else if (d.type === 'rock') {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
            ctx.beginPath();
            ctx.ellipse(sx + 4, sy + 16, 22, 7, 0, 0, Math.PI * 2);
            ctx.fill();
            const grad = ctx.createRadialGradient(sx - 6, sy - 6, 2, sx, sy, 22);
            grad.addColorStop(0, '#9a8a78');
            grad.addColorStop(1, '#5a4a38');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(sx, sy, 20, 0, Math.PI * 2);
            ctx.fill();
        } else if (d.type === 'ice') {
            ctx.fillStyle = 'rgba(180, 220, 240, 0.5)';
            ctx.beginPath();
            ctx.moveTo(sx, sy - 18);
            ctx.lineTo(sx + 12, sy);
            ctx.lineTo(sx, sy + 14);
            ctx.lineTo(sx - 12, sy);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
            ctx.beginPath();
            ctx.moveTo(sx, sy - 16);
            ctx.lineTo(sx + 6, sy - 4);
            ctx.lineTo(sx, sy + 10);
            ctx.closePath();
            ctx.fill();
        } else if (d.type === 'lava') {
            const t = performance.now() / 600;
            const pulse = 0.5 + Math.sin(t + d.x) * 0.5;
            ctx.shadowColor = '#ff4500';
            ctx.shadowBlur = 30;
            ctx.fillStyle = `rgba(255, ${100 + pulse * 80}, 30, 0.85)`;
            ctx.beginPath();
            ctx.arc(sx, sy, 22, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
            ctx.fillStyle = '#ffaa44';
            ctx.beginPath();
            ctx.arc(sx, sy, 12, 0, Math.PI * 2);
            ctx.fill();
        } else if (d.type === 'antenna') {
            ctx.strokeStyle = '#888';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(sx, sy + 20);
            ctx.lineTo(sx, sy - 30);
            ctx.stroke();
            ctx.fillStyle = '#ff3333';
            ctx.beginPath();
            ctx.arc(sx, sy - 32, 4, 0, Math.PI * 2);
            ctx.fill();
        } else if (d.type === 'crate') {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
            ctx.fillRect(sx - 16, sy + 12, 36, 6);
            ctx.fillStyle = '#a07040';
            ctx.fillRect(sx - 18, sy - 18, 36, 36);
            ctx.strokeStyle = '#5a3a20';
            ctx.lineWidth = 2;
            ctx.strokeRect(sx - 18, sy - 18, 36, 36);
            ctx.beginPath();
            ctx.moveTo(sx - 18, sy);
            ctx.lineTo(sx + 18, sy);
            ctx.moveTo(sx, sy - 18);
            ctx.lineTo(sx, sy + 18);
            ctx.stroke();
        }
    }
}

function drawGround(ctx, theme, bounds, camera) {
    const { ground, groundAccent } = theme;
    ctx.fillStyle = ground;
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);

    // Grid pattern for depth
    const grid = 80;
    const startX = Math.floor(camera.x / grid) * grid;
    const startY = Math.floor(camera.y / grid) * grid;
    ctx.strokeStyle = groundAccent;
    ctx.globalAlpha = 0.3;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = startX; x < camera.x + ctx.canvas.width + grid; x += grid) {
        ctx.moveTo(x - camera.x, 0);
        ctx.lineTo(x - camera.x, ctx.canvas.height);
    }
    for (let y = startY; y < camera.y + ctx.canvas.height + grid; y += grid) {
        ctx.moveTo(0, y - camera.y);
        ctx.lineTo(ctx.canvas.width, y - camera.y);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Bounds outline
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.lineWidth = 4;
    ctx.strokeRect(bounds.x - camera.x, bounds.y - camera.y, bounds.w, bounds.h);
}

function drawWalls(ctx, walls, theme, camera) {
    for (const w of walls) {
        const sx = w.x - camera.x;
        const sy = w.y - camera.y;
        if (sx + w.w < -50 || sx > ctx.canvas.width + 50 || sy + w.h < -50 || sy > ctx.canvas.height + 50) continue;
        // Shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.fillRect(sx + 4, sy + 6, w.w, w.h);
        // Body
        const grad = ctx.createLinearGradient(sx, sy, sx, sy + w.h);
        grad.addColorStop(0, theme.wallAccent);
        grad.addColorStop(1, theme.wall);
        ctx.fillStyle = grad;
        ctx.fillRect(sx, sy, w.w, w.h);
        // Highlight
        ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.fillRect(sx, sy, w.w, 4);
        // Outline
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.4)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(sx, sy, w.w, w.h);
    }
}

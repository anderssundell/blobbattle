// UI: menus, customization, screens
const UI = (() => {
    const colors = [
        '#4ecdc4', '#ff6b6b', '#ffe66d', '#a8e6a3', '#7ec0ee',
        '#c265ff', '#ff9a3c', '#ff5b8a', '#3a86ff', '#06d6a0',
        '#ff006e', '#fb8500'
    ];
    const eyeOptions = [
        { id: 'normal', label: '😐' },
        { id: 'angry', label: '😠' },
        { id: 'happy', label: '😊' },
        { id: 'cyclops', label: '👁' },
        { id: 'star', label: '⭐' }
    ];
    const patternOptions = [
        { id: 'none', label: '—' },
        { id: 'spots', label: '⋮' },
        { id: 'stripes', label: '≡' },
        { id: 'glow', label: '✦' },
        { id: 'heart', label: '♥' }
    ];

    let activeScreen = 'menu';
    let selectedMap = null;
    let onPlayCallback = null;

    function showScreen(id) {
        document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
        const target = document.getElementById(id + '-screen');
        if (target) target.classList.add('active');
        activeScreen = id;
        if (id === 'menu') refreshMenu();
        if (id === 'customize') initCustomize();
        if (id === 'arsenal') initArsenal();
        if (id === 'maps') initMaps();
    }

    function refreshMenu() {
        const data = Storage.get();
        document.getElementById('menu-coins').textContent = data.coins;
        document.getElementById('menu-level').textContent = data.level;
        document.getElementById('menu-blob-name').textContent = data.blob.name || 'Blob';
        drawBlobPreview(document.getElementById('menu-blob-canvas'), data.blob, 80);
    }

    function drawBlobPreview(canvas, design, radius) {
        const ctx = canvas.getContext('2d');
        const W = canvas.width, H = canvas.height;
        ctx.clearRect(0, 0, W, H);

        // Floor shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
        ctx.beginPath();
        ctx.ellipse(W / 2, H / 2 + radius * 0.85, radius * 1.05, radius * 0.32, 0, 0, Math.PI * 2);
        ctx.fill();

        const cx = W / 2, cy = H / 2;
        const grad = ctx.createRadialGradient(cx - radius * 0.3, cy - radius * 0.4, radius * 0.1, cx, cy, radius);
        grad.addColorStop(0, lighten(design.color, 0.35));
        grad.addColorStop(0.6, design.color);
        grad.addColorStop(1, darken(design.color, 0.3));
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.translate(cx, cy);
        drawPattern(ctx, design.pattern, radius, design.color);
        drawEyes(ctx, design.eyes, radius, 0);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.beginPath();
        ctx.ellipse(-radius * 0.35, -radius * 0.5, radius * 0.4, radius * 0.2, -0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    function initCustomize() {
        const data = Storage.get();
        const blob = JSON.parse(JSON.stringify(data.blob));
        const canvas = document.getElementById('customize-canvas');
        const nameInput = document.getElementById('blob-name-input');
        nameInput.value = blob.name;

        function refresh() {
            drawBlobPreview(canvas, blob, 95);
        }

        // Color grid
        const colorGrid = document.getElementById('color-grid');
        colorGrid.innerHTML = '';
        colors.forEach(c => {
            const el = document.createElement('div');
            el.className = 'color-swatch' + (c === blob.color ? ' selected' : '');
            el.style.background = c;
            el.addEventListener('click', () => {
                blob.color = c;
                colorGrid.querySelectorAll('.color-swatch').forEach(s => s.classList.remove('selected'));
                el.classList.add('selected');
                refresh();
            });
            colorGrid.appendChild(el);
        });

        // Eyes grid
        const eyesGrid = document.getElementById('eyes-grid');
        eyesGrid.innerHTML = '';
        eyeOptions.forEach(o => {
            const el = document.createElement('div');
            el.className = 'option-tile' + (o.id === blob.eyes ? ' selected' : '');
            el.textContent = o.label;
            el.addEventListener('click', () => {
                blob.eyes = o.id;
                eyesGrid.querySelectorAll('.option-tile').forEach(s => s.classList.remove('selected'));
                el.classList.add('selected');
                refresh();
            });
            eyesGrid.appendChild(el);
        });

        // Pattern grid
        const patternGrid = document.getElementById('pattern-grid');
        patternGrid.innerHTML = '';
        patternOptions.forEach(o => {
            const el = document.createElement('div');
            el.className = 'option-tile' + (o.id === blob.pattern ? ' selected' : '');
            el.textContent = o.label;
            el.addEventListener('click', () => {
                blob.pattern = o.id;
                patternGrid.querySelectorAll('.option-tile').forEach(s => s.classList.remove('selected'));
                el.classList.add('selected');
                refresh();
            });
            patternGrid.appendChild(el);
        });

        nameInput.oninput = (e) => {
            blob.name = e.target.value.trim().substring(0, 12) || 'Blob';
        };

        // Save
        document.getElementById('btn-save-customize').onclick = () => {
            blob.name = nameInput.value.trim().substring(0, 12) || 'Blob';
            Storage.update({ blob });
            showScreen('menu');
        };

        refresh();
    }

    function initArsenal() {
        const data = Storage.get();
        const list = document.getElementById('arsenal-content');
        list.innerHTML = '';
        Weapons.all().forEach(w => {
            const unlocked = data.unlockedWeapons.includes(w.id);
            const card = document.createElement('div');
            card.className = 'weapon-card' + (unlocked ? '' : ' locked') + (w.id === data.equippedWeapon ? ' selected' : '');
            card.innerHTML = `
                <div class="weapon-icon">${unlocked ? w.icon : '🔒'}</div>
                <div class="weapon-info">
                    <div class="weapon-name">${w.name}</div>
                    <div class="weapon-desc">${w.desc}</div>
                    <div class="weapon-stats">
                        <span class="weapon-stat">DMG ${w.damage}</span>
                        <span class="weapon-stat">RATE ${(1 / w.fireRate).toFixed(1)}/s</span>
                        ${w.piercing ? '<span class="weapon-stat">Pierce</span>' : ''}
                        ${w.explosive ? '<span class="weapon-stat">Explode</span>' : ''}
                        ${w.bounces ? `<span class="weapon-stat">Bounce x${w.bounces}</span>` : ''}
                    </div>
                </div>
            `;
            if (unlocked) {
                card.addEventListener('click', () => {
                    Storage.update({ equippedWeapon: w.id });
                    initArsenal();
                });
            }
            list.appendChild(card);
        });
    }

    function initMaps() {
        const data = Storage.get();
        const list = document.getElementById('maps-content');
        list.innerHTML = '';
        Maps.all().forEach(m => {
            const unlocked = data.unlockedMaps.includes(m.id);
            const card = document.createElement('div');
            card.className = 'map-card' + (unlocked ? '' : ' locked');
            const bg = `linear-gradient(135deg, ${m.theme.ground}, ${m.theme.wallAccent})`;
            card.innerHTML = `
                <div class="map-card-bg" style="background: ${bg}"></div>
                <div class="map-card-content">
                    <div class="map-name">${m.name} ${unlocked ? '' : '🔒'}</div>
                    <div class="map-desc">${m.desc}</div>
                    <div class="map-meta">Svårighet: ${'★'.repeat(Math.round(m.difficulty * 2))}</div>
                </div>
            `;
            if (unlocked) {
                card.addEventListener('click', () => {
                    selectedMap = m.id;
                    if (onPlayCallback) onPlayCallback(m.id);
                });
            }
            list.appendChild(card);
        });
    }

    function setupEvents(callbacks) {
        onPlayCallback = callbacks.onPlay;

        document.getElementById('btn-play').addEventListener('click', () => {
            const data = Storage.get();
            // Pick first unlocked map by default, or show map screen
            if (data.unlockedMaps.length === 1) {
                callbacks.onPlay(data.unlockedMaps[0]);
            } else {
                showScreen('maps');
            }
        });

        document.getElementById('btn-customize').addEventListener('click', () => showScreen('customize'));
        document.getElementById('btn-arsenal').addEventListener('click', () => showScreen('arsenal'));
        document.getElementById('btn-maps').addEventListener('click', () => showScreen('maps'));

        document.querySelectorAll('.btn-back').forEach(b => {
            b.addEventListener('click', () => showScreen(b.getAttribute('data-back')));
        });

        document.getElementById('btn-pause').addEventListener('click', () => callbacks.onPause());
        document.getElementById('btn-resume').addEventListener('click', () => callbacks.onResume());
        document.getElementById('btn-quit').addEventListener('click', () => callbacks.onQuit());
        document.getElementById('btn-retry').addEventListener('click', () => callbacks.onRetry());
        document.getElementById('btn-menu').addEventListener('click', () => callbacks.onQuit());
    }

    function showGameOver(stats, rewards) {
        document.getElementById('gameover-title').textContent = stats.victory ? 'Seger!' : 'Game Over';
        document.getElementById('final-score').textContent = stats.score;
        document.getElementById('final-coins').textContent = stats.coins;
        document.getElementById('final-waves').textContent = stats.wave;
        const list = document.getElementById('rewards-list');
        list.innerHTML = '';
        if (rewards && rewards.length) {
            rewards.forEach(r => {
                const div = document.createElement('div');
                div.className = 'reward-item';
                div.textContent = r;
                list.appendChild(div);
            });
        }
        document.getElementById('gameover-screen').classList.add('active');
    }

    function hideGameOver() {
        document.getElementById('gameover-screen').classList.remove('active');
    }

    function showPause() {
        document.getElementById('pause-screen').classList.add('active');
    }

    function hidePause() {
        document.getElementById('pause-screen').classList.remove('active');
    }

    return {
        showScreen, refreshMenu, drawBlobPreview, setupEvents,
        showGameOver, hideGameOver, showPause, hidePause
    };
})();

// Touch + mouse + keyboard controls. Two virtual joysticks.
const Input = (() => {
    const state = {
        moveX: 0, moveY: 0,         // -1..1
        aimX: 0, aimY: 0,           // -1..1
        aimActive: false,
        dashRequested: false,
        keyboard: {},
        mousePos: { x: 0, y: 0 },
        canvasRect: null
    };

    const joys = { left: null, right: null };

    function setupJoysticks() {
        joys.left = setupZone('left-zone', 'left-joystick', 'left-knob', (dx, dy, active) => {
            state.moveX = active ? dx : 0;
            state.moveY = active ? dy : 0;
        });
        joys.right = setupZone('right-zone', 'right-joystick', 'right-knob', (dx, dy, active) => {
            state.aimX = dx;
            state.aimY = dy;
            state.aimActive = active && (dx * dx + dy * dy > 0.05);
        });

        const dashBtn = document.getElementById('btn-dash');
        const onDash = (e) => {
            e.preventDefault();
            state.dashRequested = true;
        };
        dashBtn.addEventListener('touchstart', onDash, { passive: false });
        dashBtn.addEventListener('mousedown', onDash);
    }

    function setupZone(zoneId, joyId, knobId, callback) {
        const zone = document.getElementById(zoneId);
        const joy = document.getElementById(joyId);
        const knob = document.getElementById(knobId);
        let activeId = null;
        let origin = { x: 0, y: 0 };
        const radius = 55;

        function start(id, x, y) {
            if (activeId !== null) return;
            activeId = id;
            origin.x = x;
            origin.y = y;
            joy.style.left = (x - radius) + 'px';
            joy.style.top = (y - radius) + 'px';
            joy.classList.add('active');
            move(x, y);
        }

        function move(x, y) {
            const dx = x - origin.x;
            const dy = y - origin.y;
            const len = Math.sqrt(dx * dx + dy * dy);
            const max = radius;
            let nx = dx, ny = dy;
            if (len > max) {
                nx = (dx / len) * max;
                ny = (dy / len) * max;
            }
            knob.style.transform = `translate(calc(-50% + ${nx}px), calc(-50% + ${ny}px))`;
            const ratio = Math.min(len / max, 1);
            const ax = (len > 0 ? dx / len : 0) * ratio;
            const ay = (len > 0 ? dy / len : 0) * ratio;
            callback(ax, ay, true);
        }

        function end() {
            activeId = null;
            joy.classList.remove('active');
            knob.style.transform = 'translate(-50%, -50%)';
            callback(0, 0, false);
        }

        // Touch events
        zone.addEventListener('touchstart', (e) => {
            e.preventDefault();
            for (const t of e.changedTouches) {
                if (activeId === null) {
                    start(t.identifier, t.clientX, t.clientY);
                    break;
                }
            }
        }, { passive: false });

        zone.addEventListener('touchmove', (e) => {
            e.preventDefault();
            for (const t of e.changedTouches) {
                if (t.identifier === activeId) {
                    move(t.clientX, t.clientY);
                }
            }
        }, { passive: false });

        const endHandler = (e) => {
            for (const t of e.changedTouches) {
                if (t.identifier === activeId) {
                    end();
                }
            }
        };
        zone.addEventListener('touchend', endHandler);
        zone.addEventListener('touchcancel', endHandler);

        // Mouse fallback (desktop testing)
        zone.addEventListener('mousedown', (e) => {
            e.preventDefault();
            start('mouse', e.clientX, e.clientY);
            const onMove = (ev) => move(ev.clientX, ev.clientY);
            const onUp = () => {
                end();
                window.removeEventListener('mousemove', onMove);
                window.removeEventListener('mouseup', onUp);
            };
            window.addEventListener('mousemove', onMove);
            window.addEventListener('mouseup', onUp);
        });

        return { reset: end };
    }

    function setupKeyboard() {
        window.addEventListener('keydown', (e) => {
            state.keyboard[e.code] = true;
            updateFromKeyboard();
            if (e.code === 'Space') {
                state.dashRequested = true;
            }
        });
        window.addEventListener('keyup', (e) => {
            state.keyboard[e.code] = false;
            updateFromKeyboard();
        });
    }

    function updateFromKeyboard() {
        let dx = 0, dy = 0;
        if (state.keyboard['KeyW'] || state.keyboard['ArrowUp']) dy -= 1;
        if (state.keyboard['KeyS'] || state.keyboard['ArrowDown']) dy += 1;
        if (state.keyboard['KeyA'] || state.keyboard['ArrowLeft']) dx -= 1;
        if (state.keyboard['KeyD'] || state.keyboard['ArrowRight']) dx += 1;
        if (dx || dy) {
            const len = Math.sqrt(dx * dx + dy * dy) || 1;
            state.moveX = dx / len;
            state.moveY = dy / len;
        } else if (!joys.left || !document.getElementById('left-joystick').classList.contains('active')) {
            state.moveX = 0;
            state.moveY = 0;
        }
    }

    function setupMouse(canvas) {
        canvas.addEventListener('mousemove', (e) => {
            const r = canvas.getBoundingClientRect();
            state.mousePos.x = e.clientX - r.left;
            state.mousePos.y = e.clientY - r.top;
        });
        canvas.addEventListener('mousedown', () => { state.mouseDown = true; });
        canvas.addEventListener('mouseup', () => { state.mouseDown = false; });
        canvas.addEventListener('mouseleave', () => { state.mouseDown = false; });
    }

    function consumeDash() {
        const v = state.dashRequested;
        state.dashRequested = false;
        return v;
    }

    function reset() {
        state.moveX = 0; state.moveY = 0;
        state.aimX = 0; state.aimY = 0;
        state.aimActive = false;
        state.dashRequested = false;
        if (joys.left) joys.left.reset();
        if (joys.right) joys.right.reset();
    }

    function init() {
        setupJoysticks();
        setupKeyboard();
    }

    return { state, init, setupMouse, consumeDash, reset };
})();

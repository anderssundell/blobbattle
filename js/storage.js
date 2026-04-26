// Persistent save/load via localStorage
const Storage = (() => {
    const KEY = 'blobBattleSave_v1';

    const defaultData = {
        blob: {
            name: 'Blob',
            color: '#4ecdc4',
            eyes: 'normal',
            pattern: 'none'
        },
        unlockedWeapons: ['pistol'],
        equippedWeapon: 'pistol',
        unlockedMaps: ['forest'],
        coins: 0,
        level: 1,
        xp: 0,
        highScore: 0,
        totalKills: 0,
        bestWave: 0
    };

    let data = null;

    function load() {
        try {
            const raw = localStorage.getItem(KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                data = Object.assign({}, defaultData, parsed);
                data.blob = Object.assign({}, defaultData.blob, parsed.blob || {});
            } else {
                data = JSON.parse(JSON.stringify(defaultData));
            }
        } catch (e) {
            data = JSON.parse(JSON.stringify(defaultData));
        }
        return data;
    }

    function save() {
        try {
            localStorage.setItem(KEY, JSON.stringify(data));
        } catch (e) {
            console.warn('Save failed', e);
        }
    }

    function get() {
        if (!data) load();
        return data;
    }

    function update(patch) {
        if (!data) load();
        Object.assign(data, patch);
        save();
    }

    function unlockWeapon(id) {
        if (!data) load();
        if (!data.unlockedWeapons.includes(id)) {
            data.unlockedWeapons.push(id);
            save();
            return true;
        }
        return false;
    }

    function unlockMap(id) {
        if (!data) load();
        if (!data.unlockedMaps.includes(id)) {
            data.unlockedMaps.push(id);
            save();
            return true;
        }
        return false;
    }

    function addCoins(n) {
        if (!data) load();
        data.coins += n;
        save();
    }

    function addXP(n) {
        if (!data) load();
        data.xp += n;
        const needed = data.level * 100;
        while (data.xp >= needed) {
            data.xp -= data.level * 100;
            data.level += 1;
        }
        save();
    }

    function reset() {
        data = JSON.parse(JSON.stringify(defaultData));
        save();
    }

    return { load, save, get, update, unlockWeapon, unlockMap, addCoins, addXP, reset };
})();

// Bootstrap
window.addEventListener('load', () => {
    Storage.load();
    Input.init();

    const canvas = document.getElementById('game-canvas');
    game = new Game(canvas);

    UI.setupEvents({
        onPlay: (mapId) => {
            UI.showScreen('game');
            UI.hideGameOver();
            game.start(mapId);
        },
        onPause: () => game.pause(),
        onResume: () => game.resume(),
        onRetry: () => {
            UI.hideGameOver();
            game.start(game.map.id);
        },
        onQuit: () => {
            UI.hideGameOver();
            game.quit();
        }
    });

    UI.showScreen('menu');

    // Prevent default touch behaviors that scroll/zoom
    document.addEventListener('gesturestart', (e) => e.preventDefault());
    document.addEventListener('touchmove', (e) => {
        if (e.touches.length > 1) e.preventDefault();
    }, { passive: false });
});

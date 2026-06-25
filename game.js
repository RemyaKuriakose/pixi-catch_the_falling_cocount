import { Application, Text, Sprite, Assets } from "https://unpkg.com/pixi.js@8.1.0/dist/pixi.mjs";

(async () => {
    // 1. Initialize PixiJS Application
    const app = new Application();
    await app.init({
        width: 800,
        height: 600,
        backgroundColor: 0x101025,
        resolution: window.devicePixelRatio || 1,
        autoDensity: true,
    });
    document.body.appendChild(app.canvas);

    // Load the assets (Background, Player asset, and Item asset)
    const [backgroundTexture, playerTexture, itemTexture] = await Promise.all([
        Assets.load('./public/assets/background_image.png'),
        Assets.load('./public/assets/player_basket_image.png'),  // <-- Path to player image
        Assets.load('./public/assets/cocount_image.png')    // <-- Path to item image
    ]);

    // 2. Level Configuration Data
    const LEVELS = [
        { level: 1, targetScore: 5,  fallSpeed: 4,  paddleColor: 0x00ffcc, itemColor: 0xffd700, name: "Level 1: Steady Start" },
        { level: 2, targetScore: 12, fallSpeed: 6,  paddleColor: 0x00ffaa, itemColor: 0xff9900, name: "Level 2: Picking Up" },
        { level: 3, targetScore: 20, fallSpeed: 8,  paddleColor: 0x33ccff, itemColor: 0xff5555, name: "Level 3: Rapid Fall" },
        { level: 4, targetScore: 30, fallSpeed: 10, paddleColor: 0xda70d6, itemColor: 0x00ffff, name: "Level 4: Gravity Warp" },
        { level: 5, targetScore: 42, fallSpeed: 13, paddleColor: 0xff007f, itemColor: 0x7fff00, name: "Level 5: Hyper Drive" },
        { level: 6, targetScore: 55, fallSpeed: 16, paddleColor: 0xff3333, itemColor: 0xffffff, name: "Level 6: Cosmic Chaos" }
    ];

    // Game State Variables
    let currentLevelIndex = 0;
    let score = 0;
    let isGameOver = false;

    // --- Add keyboard state tracking ---
    const keys = {
        left: false,
        right: false
    };
    const playerSpeed = 10; // Adjust this for keyboard responsiveness

    // Get current level parameters safely
    function getLevel() {
        return LEVELS[currentLevelIndex] || LEVELS[LEVELS.length - 1];
    }

    // Create the background Sprite and add it first
    const background = new Sprite(backgroundTexture);
    background.width = app.screen.width;
    background.height = app.screen.height;
    app.stage.addChild(background);

    // 3. Create Game Sprites from Textures
    const player = new Sprite(playerTexture);
    player.anchor.set(0.5); // Centers the pivot for movement and collision math
    player.width = 100;     // Forces the sprite to match original player box size
    player.height = 100;
    app.stage.addChild(player);

    const item = new Sprite(itemTexture);
    item.anchor.set(0.5);   // Centers the pivot
    item.width = 30;         // Forces sprite width to match original circle radius (15 * 2)
    item.height = 30;
    app.stage.addChild(item);

    // 4. Create User Interface (UI) Elements
    const scoreText = new Text({
        text: 'Score: 0',
        style: { fontFamily: 'Anton', fontSize: 30,fontWeight: 'bold', fill: ' #FFFF00 '}
    });
    scoreText.x = 20;
    scoreText.y = 20;
    app.stage.addChild(scoreText);

    const levelText = new Text({
        text: '',
        style: { fontFamily: 'Arial', fontSize: 30, fill:' #FFFF00' ,fontWeight: 'bold', align: 'right' }
    });
    levelText.y = 20;
    app.stage.addChild(levelText);

    // Central overlay message for Level Up or Game Over announcement
    const messageText = new Text({
        text: '',
        style: { fontFamily: 'Arial', fontSize: 40, fill: 0x000000, fontWeight: 'bold', align: 'center' }
    });
    messageText.anchor.set(0.5);
    messageText.x = app.screen.width / 2;
    messageText.y = app.screen.height / 2;
    app.stage.addChild(messageText);

    // 5. Setup / Level Update Logic
    function applyLevelSettings() {
        const config = getLevel();

        // Dynamically color tint sprites instead of redrawing shapes
        //player.tint = config.paddleColor;
        player.x = app.screen.width / 2;
        player.y = app.screen.height - 40;

        item.tint = config.itemColor;
        resetItem();

        // Update Header UI positioning text
        levelText.text = config.name;
        levelText.x = app.screen.width - levelText.width - 20;

        // Flash level name in center briefly
        flashMessage(config.name, 2000);
    }

    function resetItem() {
        item.x = Math.random() * (app.screen.width - 30) + 15;
        item.y = -20;
    }

    function flashMessage(txt, duration) {
        messageText.text = txt;
        messageText.visible = true;
        setTimeout(() => {
            if (!isGameOver) messageText.visible = false;
        }, duration);
    }

    // 6. Interactive Paddle Controls

    // --- Modify Mouse/Pointer Control ---
    app.stage.eventMode = 'static';
    app.stage.hitArea = app.screen;
    app.stage.on('pointermove', (event) => {
        if (isGameOver) return;
        player.x = event.global.x;
        clampPlayer(); // Use the shared clamping logic
    });

    // --- Add Keyboard Controls Section ---
    // Keydown handler
    window.addEventListener('keydown', (e) => {
        if (isGameOver) return;
        if (e.key === 'ArrowLeft' || e.key === 'Left') {
            keys.left = true;
        }
        if (e.key === 'ArrowRight' || e.key === 'Right') {
            keys.right = true;
        }
    });

    // Keyup handler
    window.addEventListener('keyup', (e) => {
        if (e.key === 'ArrowLeft' || e.key === 'Left') {
            keys.left = false;
        }
        if (e.key === 'ArrowRight' || e.key === 'Right') {
            keys.right = false;
        }
    });

    // Share boundaries restriction logic
    function clampPlayer() {
        if (player.x < 50) player.x = 50;
        if (player.x > app.screen.width - 50) player.x = app.screen.width - 50;
    }

    // 7. Core Game Loop
    app.ticker.add((ticker) => {
        if (isGameOver) return;

        const currentConfig = getLevel();

        // --- Handle Keyboard Movement in Game Loop ---
        if (keys.left) {
            player.x -= playerSpeed * ticker.deltaTime;
        }
        if (keys.right) {
            player.x += playerSpeed * ticker.deltaTime;
        }
        
        // Boundaries restriction (applied after keyboard or mouse move)
        clampPlayer();

        // Fall handling
        item.y += currentConfig.fallSpeed * ticker.deltaTime;

        // Bounding Calculations
        const playerLeft = player.x - 50;
        const playerRight = player.x + 50;
        const playerTop = player.y - 30;
        const playerBottom = player.y + 30;

        // Collision Check
        if (item.y + 15 >= playerTop && 
            item.y - 15 <= playerBottom && 
            item.x + 15 >= playerLeft && 
            item.x - 15 <= playerRight) {
            
            score += 1;
            scoreText.text = `Score: ${score}`;
            resetItem();

            // Check if player reaches current level threshold target
            if (score >= currentConfig.targetScore) {
                if (currentLevelIndex < LEVELS.length - 1) {
                    currentLevelIndex++;
                    applyLevelSettings();
                } else {
                    isGameOver = true;
                    item.visible = false;
                    flashMessage(`🎉 VICTORY! 🎉\nYou beat all 6 levels!\nFinal Score: ${score}`, 999999);
                }
            }
        }

        // If item falls off-screen without catch
        if (item.y > app.screen.height + 20) {
            resetItem();
        }
    });

    // Initialize Game State for the first time
    applyLevelSettings();
})();
class Load extends Phaser.Scene {
    constructor() {
        super("loadScene");
    }

    preload() {
        this.load.setPath("./assets/");

        this.load.tilemapTiledJSON("platformer-level-1", "demo_map.tmj");

        // Opaque version — stays as the tilemap layer image (ground tiles look fine solid)
        this.load.image("tilemap_tiles", "monochrome_tilemap_packed.png");

        // Transparent version — used for all sprites (player, coins, particles)
        // Just copy monochrome_tilemap_transparent_packed.png into your assets/ folder
        this.load.spritesheet("tilemap_sheet", "monochrome_tilemap_transparent_packed.png", {
            frameWidth: 16,
            frameHeight: 16
        });
    }

    create() {
        // --- Sprite frame references ---
        my.COIN_FRAME   = 62;
        my.PLAYER_FRAME = 260;
        my.SPRING_NORMAL_FRAME = 163;
        my.SPRING_DOWN_FRAME = 164;
        my.SPRING_UP_FRAME = 165;
        my.SPIKE_FRAME = 183;
        my.CHAINSAW_FRAME = 123;
        my.BREAK_NORMAL_LEFT = 84;
        my.BREAK_NORMAL_MID = 85;
        my.BREAK_NORMAL_RIGHT = 86;
        my.BREAK_BROKEN_LEFT = 144;
        my.BREAK_BROKEN_MID = 145;
        my.BREAK_BROKEN_RIGHT = 146;
        my.MONSTER_WALK_1 = 341;
        my.MONSTER_WALK_2 = 342;
        my.MONSTER_DEAD_1 = 340;
        my.MONSTER_DEAD_2 = 344;

        // --- Generate particle texture at runtime (no extra image file needed) ---
        // A simple 4x4 white square used for all particle effects.
        // Tint is applied per-emitter to give each effect its own color.
        let gfx = this.make.graphics({ x: 0, y: 0, add: false });
        gfx.fillStyle(0xffffff);
        gfx.fillRect(0, 0, 4, 4);
        gfx.generateTexture("particle", 4, 4);
        gfx.destroy();

        // --- Player animations ---
        this.anims.create({
            key: 'walk',
            frames: this.anims.generateFrameNumbers('tilemap_sheet', { start: 261, end: 263 }),
            frameRate: 8,
            repeat: -1
        });
        this.anims.create({
            key: 'idle',
            frames: [{ key: 'tilemap_sheet', frame: my.PLAYER_FRAME }],
            frameRate: 1
        });
        this.anims.create({
            key: 'jump',
            frames: [{ key: 'tilemap_sheet', frame: 264 }],
            frameRate: 1
        });

        this.anims.create({
            key: "springBounce",
            frames: [
                { key: "tilemap_sheet", frame: my.SPRING_DOWN_FRAME },
                { key: "tilemap_sheet", frame: my.SPRING_UP_FRAME },
                { key: "tilemap_sheet", frame: my.SPRING_NORMAL_FRAME }
            ],
            frameRate: 12,
            repeat: 0
        });

        this.anims.create({
            key: "monsterWalk",
            frames: [
                { key: "tilemap_sheet", frame: my.MONSTER_WALK_1 },
                { key: "tilemap_sheet", frame: my.MONSTER_WALK_2 }
            ],
            frameRate: 4,
            repeat: -1
        });

        this.anims.create({
            key: "monsterDie",
            frames: [
                { key: "tilemap_sheet", frame: my.MONSTER_DEAD_1 },
                { key: "tilemap_sheet", frame: my.MONSTER_DEAD_2 }
            ],
            frameRate: 8,
            repeat: 0
        });

        this.scene.start("platformerScene");
    }
}
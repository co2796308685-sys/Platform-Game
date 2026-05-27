class Platformer extends Phaser.Scene {
    constructor() {
        super("platformerScene");
    }

    init() {
        this.ACCELERATION = 400;
        this.DRAG = 900;
        this.physics.world.gravity.y = 1500;
        this.JUMP_VELOCITY = -450;
        this.PARTICLE_VELOCITY = 50;
        this.JUMP_UPGRADE = 75;
        this.SCALE = 3.0;
        this.MAX_SPEED = 200;
        this.treasureCount = 0;
        this.totalTreasure = 8;
        this.gameEnded = false;
        this.SPRING_VELOCITY = -700;
        this.isDead = false;
        this.shadowSpeed = 600;
        this.shadowDuration = 300;
        this.shadowCooldown = 700;
        this.lastShadowAttack = 0;
        this.facing = 1;
        this.shadowAttacks = [];

        // Used to detect the moment the player lands (air -> ground transition)
        this.wasOnGround = false;
    }

    create() {
        // Tilemap
        this.map = this.add.tilemap("platformer-level-1", 16, 16, 100, 20);
        this.tileset = this.map.addTilesetImage("monochrome", "tilemap_tiles");
        this.backGroundLayer = this.map.createLayer("Background", this.tileset, 0, 0);
        this.groundLayer = this.map.createLayer("ground", this.tileset, 0, 0);
        this.groundLayer.setCollisionByProperty({ collides: true });

        // Player
        my.sprite.player = this.physics.add.sprite(50, 200, "tilemap_sheet", my.PLAYER_FRAME);
        my.sprite.player.setMaxVelocity(this.MAX_SPEED, 1000);
        my.sprite.player.setCollideWorldBounds(true);
        this.physics.add.collider(my.sprite.player, this.groundLayer);

        // Spring
        this.springs = this.map.createFromObjects("Objects", {
            name: "spring",
            key: "tilemap_sheet",
            frame: my.SPRING_NORMAL_FRAME
        });

        this.physics.world.enable(this.springs, Phaser.Physics.Arcade.STATIC_BODY);
        this.springGroup = this.add.group(this.springs);

        // Spring Jump
        this.physics.add.overlap(my.sprite.player, this.springGroup, (player, spring) => {
            if (player.body.velocity.y >= 0 && player.y < spring.y) {
                this.useSpring(player, spring);
            }
        });

        // Treasure Platform
        this.throneGemGroup = this.physics.add.staticGroup();
        this.physics.add.collider(my.sprite.player, this.throneGemGroup);

        // Treasure
        this.treasures = this.map.createFromObjects("Objects", {
            name: "treasure",
            key: "tilemap_sheet",
            frame: my.COIN_FRAME
        });

        // Spike
        this.spikes = this.map.createFromObjects("Objects", {
            name: "spike",
            key: "tilemap_sheet",
            frame: my.SPIKE_FRAME
        });

        // Chainsaw
        this.chainsaw = this.map.createFromObjects("Objects", {
            name: "chainsaw",
            key: "tilemap_sheet",
            frame: my.CHAINSAW_FRAME
        });


        this.physics.world.enable(this.spikes, Phaser.Physics.Arcade.STATIC_BODY);
        this.spikeGroup = this.add.group(this.spikes);
        this.physics.add.overlap(my.sprite.player, this.spikeGroup, () => {
            this.killPlayer();
        });

        this.physics.world.enable(this.chainsaw, Phaser.Physics.Arcade.STATIC_BODY);
        this.chainsawGroup = this.add.group(this.chainsaw);
        this.physics.add.overlap(my.sprite.player, this.chainsaw, () => {
            this.killPlayer();
        });

        for (let spike of this.spikes) {
            spike.body.setSize(10, 8);
            spike.body.setOffset(3, 8);
        }

        for (let chainsaw of this.chainsaw) {
            chainsaw.body.setSize(10, 8);
            chainsaw.body.setOffset(3, 8);
        }

        // Break Platform
        this.breakPlatformGroup = this.physics.add.staticGroup();
        this.breakPlatforms = [];

        let breakObjects = this.map.getObjectLayer("Objects").objects.filter(obj => {
            return obj.name === "breakPlatform";
        });

        for (let obj of breakObjects) {
            this.createBreakPlatform(obj);
        }

        this.physics.add.collider(my.sprite.player, this.breakPlatformGroup, (player, part) => {
            if (player.body.velocity.y >= 0 && player.y < part.y) {
                this.triggerBreakPlatform(part.parentPlatform);
            }
        });

        // Monster
        this.monsters = this.map.createFromObjects("Objects", {
            name: "monster",
            key: "tilemap_sheet",
            frame: my.MONSTER_WALK_1
        });

        this.physics.world.enable(this.monsters, Phaser.Physics.Arcade.DYNAMIC_BODY);
        this.monsterGroup = this.add.group(this.monsters);

        for (let monster of this.monsters) {
            monster.body.setAllowGravity(false);
            monster.body.setCollideWorldBounds(false);

            monster.speed = 45;
            monster.direction = 1;
            monster.startX = monster.x;
            monster.patrolDistance = 40;
            monster.isDead = false;

            monster.play("monsterWalk");
        }

        this.physics.add.overlap(my.sprite.player, this.monsterGroup, (player, monster) => {
            if (monster.isDead) return;

            this.killPlayer();
        });

        // Position of Treaure
        this.throneGemPositions = [
            { x: 40, y: 245 },
            { x: 55, y: 245 },
            { x: 40, y: 225 },
            { x: 55, y: 225 },
            { x: 40, y: 205 },
            { x: 55, y: 205 },
            { x: 40, y: 185 },
            { x: 55, y: 185 }
        ];

        this.physics.world.enable(this.treasures, Phaser.Physics.Arcade.STATIC_BODY);
        this.treasureGroup = this.add.group(this.treasures);

        // Particle Effects
        my.vfx.runLeft = this.add.particles(0, 0, "particle", {
            tint: 0xaaaaaa,
            speed: { min: 10, max: 40 },
            angle: { min: 0, max: 40 },       // shoots right (behind leftward movement)
            scale: { start: 0.6, end: 0 },
            lifespan: 250,
            quantity: 5,
            frequency: 60,
            emitting: false
        });

        my.vfx.runRight = this.add.particles(0, 0, "particle", {
            tint: 0xaaaaaa,
            speed: { min: 10, max: 40 },
            angle: { min: 340, max: 180 },    // shoots left (behind rightward movement)
            scale: { start: 0.6, end: 0 },
            lifespan: 250,
            quantity: 5,
            frequency: 60,
            emitting: false
        });

        // Jump burst: white, fires downward on the frame the player jumps.
        // explode() is called in update() on the jump keypress frame.
        my.vfx.jump = this.add.particles(0, 0, "particle", {
            tint: 0xffffff,
            speed: { min: 40, max: 120 },
            angle: { min: 220, max: 320 }, // downward fan
            scale: { start: 0.8, end: 0 },
            lifespan: 300,
            emitting: false
        });

        // Land burst: white, fires outward on the frame the player touches ground.
        // explode() is called in update() on the landing frame.
        my.vfx.land = this.add.particles(0, 0, "particle", {
            tint: 0xffffff,
            speed: { min: 30, max: 100 },
            angle: { min: 180, max: 360 }, // spreads left and right
            scale: { start: 0.7, end: 0 },
            lifespan: 300,
            emitting: false
        });

        // Coin collect burst: yellow, fires in all directions at coin position.
        // explode() is called inside the overlap callback above.
        my.vfx.collect = this.add.particles(0, 0, "particle", {
            tint: 0xffdd00,             // gold/yellow
            speed: { min: 60, max: 180 },
            angle: { min: 0, max: 360 },
            scale: { start: 0.9, end: 0 },
            lifespan: 400,
            emitting: false
        });

        // HUD
        this.coinText = this.add.text(16, 16, this.getHUDText(), {
            fontSize: '8px',
            fill: '#ffffff',
            backgroundColor: '#000000',
            padding: { x: 4, y: 4 }
        }).setScrollFactor(0);

        this.upgradeText = this.add.text(
            this.cameras.main.width / 2, 40, '', {
            fontSize: '10px',
            fill: '#ffff00',
            backgroundColor: '#000000',
            padding: { x: 6, y: 4 }
        }).setScrollFactor(0).setOrigin(0.5, 0).setVisible(false);

        // Input
        cursors = this.input.keyboard.createCursorKeys();
        this.rKey = this.input.keyboard.addKey('R');
        this.zKey = this.input.keyboard.addKey('Z');

        this.physics.world.createDebugGraphic();
        this.physics.world.drawDebug = false;
        this.input.keyboard.on('keydown-D', () => {
            this.physics.world.drawDebug = !this.physics.world.drawDebug;
            this.physics.world.debugGraphic.clear();
        }, this);

        // Camera
        this.cameras.main.setBounds(0, 0, this.map.widthInPixels, this.map.heightInPixels);
        this.cameras.main.startFollow(my.sprite.player, true, 0.25, 0.25);
        this.cameras.main.setDeadzone(50, 50);
        this.cameras.main.setZoom(this.SCALE);

        // Collect Treasure
        this.physics.add.overlap(my.sprite.player, this.treasureGroup, (player, treasure) => {
            my.vfx.collect.explode(12, treasure.x, treasure.y);
            treasure.destroy();
            this.treasureCount += 1;
            if (this.treasureCount < this.totalTreasure) {
                this.addGemToThrone();
            }

            this.updateHUD();

            if (this.treasureCount >= this.totalTreasure) {
                this.winGame();
            }
        });
    }

    update(time, delta) {
        let dt = delta / 1000;

        const onGround = my.sprite.player.body.blocked.down;
        const px = my.sprite.player.x;
        const py = my.sprite.player.y;
        const halfH = my.sprite.player.height / 2;

        if (this.gameEnded || this.isDead) {
            if (Phaser.Input.Keyboard.JustDown(this.rKey)) {
                this.scene.restart();
            }
            return;
        }

        if (cursors.left.isDown) {
            this.facing = -1;
            my.sprite.player.setAccelerationX(-this.ACCELERATION);
            my.sprite.player.setFlip(true, false);
            my.sprite.player.anims.play('walk', true);

            if (onGround) {
                my.vfx.runLeft.setPosition(px + 4, py + halfH);
                my.vfx.runLeft.start();
            }
            my.vfx.runRight.stop();

        } else if (cursors.right.isDown) {
            this.facing = 1;
            my.sprite.player.setAccelerationX(this.ACCELERATION);
            my.sprite.player.resetFlip();
            my.sprite.player.anims.play('walk', true);

            if (onGround) {
                my.vfx.runRight.setPosition(px - 4, py + halfH);
                my.vfx.runRight.start();
            }

            my.vfx.runLeft.stop();

        } else {
            my.sprite.player.setAccelerationX(0);
            my.sprite.player.setDragX(this.DRAG);
            my.sprite.player.anims.play('idle');
            my.vfx.runLeft.stop();
            my.vfx.runRight.stop();
        }

        if (
            Phaser.Input.Keyboard.JustDown(this.zKey) &&
            this.time.now > this.lastShadowAttack + this.shadowCooldown
        ) {
            this.createShadowAttack();
            this.lastShadowAttack = this.time.now;
        }

        // Stop both when airborne
        if (!onGround) {
            my.vfx.runLeft.stop();
            my.vfx.runRight.stop();
            my.sprite.player.anims.play('jump');
        }

        // Jump — burst fires the frame the key is pressed
        if (onGround && Phaser.Input.Keyboard.JustDown(cursors.up)) {
            my.sprite.player.body.setVelocityY(this.JUMP_VELOCITY);
            my.vfx.jump.explode(10, px, py + halfH);
        }

        // Landing — fires the frame the player first touches the ground
        if (!this.wasOnGround && onGround) {
            my.vfx.land.explode(14, px, py + halfH);
        }
        this.wasOnGround = onGround;

        if (Phaser.Input.Keyboard.JustDown(this.rKey)) {
            this.scene.restart();
        }

        if (my.sprite.player.y > this.map.heightInPixels + 50) {
            this.killPlayer();
        }

        // Monster Movement
        for (let monster of this.monsters) {
            if (monster.isDead) continue;

            monster.x += monster.speed * monster.direction * dt;

            if (monster.x > monster.startX + monster.patrolDistance) {
                monster.x = monster.startX + monster.patrolDistance;
                monster.direction = -1;
                monster.setFlip(true, false);
            }

            if (monster.x < monster.startX - monster.patrolDistance) {
                monster.x = monster.startX - monster.patrolDistance;
                monster.direction = 1;
                monster.resetFlip();
            }
        }
    }

    // Helpers

    getHUDText() {
        return `Treasures: ${this.treasureCount} / ${this.totalTreasure}`;
    }

    updateHUD() {
        this.coinText.setText(this.getHUDText());
    }

    showUpgradeMessage() {
        this.upgradeText
            .setText(`Jump upgraded! (${Math.abs(this.JUMP_VELOCITY - this.JUMP_UPGRADE)} → ${Math.abs(this.JUMP_VELOCITY)})`)
            .setVisible(true);

        this.time.delayedCall(2000, () => {
            this.upgradeText.setVisible(false);
        });
    }

    winGame() {
        if (this.gameEnded) return;

        this.gameEnded = true;

        my.sprite.player.setAccelerationX(0);
        my.sprite.player.setVelocity(0, 0);

        this.add.text(
            this.cameras.main.scrollX + this.cameras.main.width / 2,
            this.cameras.main.scrollY + this.cameras.main.height / 2,
            "YOU COLLECTED ALL TREASURES\nAND BRCOME A GREAT MONSTER!\nPress R to Restart",
            {
                fontSize: "16px",
                fill: "#ffffff",
                backgroundColor: "#000000",
                padding: { x: 8, y: 8 },
                align: "center"
            }
        ).setOrigin(0.5);
    }

    addGemToThrone() {
        let index = this.treasureCount - 1;

        if (index >= this.throneGemPositions.length) {
            return;
        }

        let pos = this.throneGemPositions[index];
        let gem = this.throneGemGroup.create(
            pos.x,
            pos.y,
            "tilemap_sheet",
            my.COIN_FRAME
        );

        gem.setScale(1.0);
        gem.refreshBody();
    }

    useSpring(player, spring) {
        if (spring.cooldown) return;

        spring.cooldown = true;
        player.body.setVelocityY(this.SPRING_VELOCITY);

        spring.play("springBounce");

        spring.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
            spring.setFrame(my.SPRING_NORMAL_FRAME);
        });

        this.time.delayedCall(300, () => {
            spring.cooldown = false;
        });
    }

    killPlayer() {
        if (this.isDead || this.gameEnded) return;

        this.isDead = true;

        my.sprite.player.setAccelerationX(0);
        my.sprite.player.setVelocity(0, 0);

        my.vfx.runLeft.stop();
        my.vfx.runRight.stop();

        this.add.text(
            this.cameras.main.scrollX + this.cameras.main.width / 2,
            this.cameras.main.scrollY + this.cameras.main.height / 2,
            "YOU DIED\nPress R to Restart",
            {
                fontSize: "16px",
                fill: "#ff4444",
                backgroundColor: "#000000",
                padding: { x: 8, y: 8 },
                align: "center"
            }
        ).setOrigin(0.5);
    }

    createBreakPlatform(obj) {
        const tileSize = 16;

        let tileCount = Math.max(2, Math.round(obj.width / tileSize));

        let platform = {
            parts: [],
            isBreaking: false
        };

        for (let i = 0; i < tileCount; i++) {
            let frame;

            if (i === 0) {
                frame = my.BREAK_NORMAL_LEFT;
            } else if (i === tileCount - 1) {
                frame = my.BREAK_NORMAL_RIGHT;
            } else {
                frame = my.BREAK_NORMAL_MID;
            }

            let part = this.breakPlatformGroup.create(
                obj.x + tileSize / 2 + i * tileSize,
                obj.y + tileSize / 2,
                "tilemap_sheet",
                frame
            );
            part.setDepth(20);
            part.setTint(0xff0000);
            part.refreshBody();

            part.parentPlatform = platform;
            part.partIndex = i;
            part.tileCount = tileCount;
            part.refreshBody();

            platform.parts.push(part);
        }

        this.breakPlatforms.push(platform);
    }

    triggerBreakPlatform(platform) {
        if (platform.isBreaking) return;

        platform.isBreaking = true;

        this.time.delayedCall(1000, () => {
            for (let i = 0; i < platform.parts.length; i++) {
                let part = platform.parts[i];

                if (i === 0) {
                    part.setFrame(my.BREAK_BROKEN_LEFT);
                } else if (i === platform.parts.length - 1) {
                    part.setFrame(my.BREAK_BROKEN_RIGHT);
                } else {
                    part.setFrame(my.BREAK_BROKEN_MID);
                }
            }
        });

        this.time.delayedCall(2000, () => {
            for (let part of platform.parts) {
                part.disableBody(true, true);
            }
        });

        this.time.delayedCall(7000, () => {
            for (let i = 0; i < platform.parts.length; i++) {
                let part = platform.parts[i];

                part.enableBody(false, part.x, part.y, true, true);

                if (i === 0) {
                    part.setFrame(my.BREAK_NORMAL_LEFT);
                } else if (i === platform.parts.length - 1) {
                    part.setFrame(my.BREAK_NORMAL_RIGHT);
                } else {
                    part.setFrame(my.BREAK_NORMAL_MID);
                }

                part.refreshBody();
            }

            platform.isBreaking = false;
        });
    }

    createShadowAttack() {
        let player = my.sprite.player;
        let frame = player.frame.name;
        let shadowCount = 4;
        let baseDistance = 45;

        for (let i = 0; i < shadowCount; i++) {
            let shadow = this.physics.add.sprite(
                player.x,
                player.y,
                "tilemap_sheet",
                frame
            );

            shadow.setFlipX(player.flipX);
            shadow.setAlpha(0.55 - i * 0.08);
            shadow.setTint(0x99ccff);
            shadow.setDepth(50);

            shadow.body.setAllowGravity(false);
            let targetX = player.x + this.facing * (baseDistance + i * 12);
            let targetY = player.y;

            this.physics.add.overlap(shadow, this.monsterGroup, (shadowObj, monster) => {
                if (monster.isDead) return;
                this.killMonster(monster);
            });

            this.tweens.add({
                targets: shadow,
                x: targetX,
                y: targetY,
                alpha: 0.35,
                duration: 90,
                delay: i * 20,
                ease: "Sine.easeOut",

                onComplete: () => {
                    this.tweens.add({
                        targets: shadow,
                        x: player.x,
                        y: player.y,
                        alpha: 0,
                        duration: 90,
                        ease: "Sine.easeIn",

                        onComplete: () => {
                            shadow.destroy();
                        }
                    });
                }
            });
        }
    }

    killMonster(monster) {
        if (monster.isDead) return;

        monster.isDead = true;

        monster.body.enable = false;
        monster.body.setVelocity(0, 0);

        monster.play("monsterDie");

        monster.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
            monster.destroy();
        });
    }
}
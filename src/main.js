"use strict";

let config = {
    parent: 'phaser-game',
    type: Phaser.CANVAS,
    render: {
        pixelArt: true  // prevent pixel art from blurring when scaled
    },
    physics: {
        default: 'arcade',
        arcade: {
            debug: false,
            gravity: { x: 0, y: 0 }  // per-scene gravity set in Platformer.init()
        }
    },
    width: 1440,
    height: 900,
    scene: [Load, Platformer]
};

var cursors;
var my = { sprite: {}, text: {}, vfx: {} };

const game = new Phaser.Game(config);
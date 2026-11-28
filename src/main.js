import Phaser from "phaser";

const SPEED_PLAYER = 200;
const BASE_PERSONAJE = 40; // 40 = gorra celeste (8 = blanco/lila, 72 = naranja)

class Escena extends Phaser.Scene {

    preload() {
        this.load.spritesheet("jugador", "./src/assets/spritesPersonaje/personajeNuevo.png", {
            frameWidth: 16,
            frameHeight: 24,
            margin: 0,
            spacing: 0
        });
    }

    create() {
        // Inicia mirando hacia abajo en su skin (frame 44) o cambia a BASE_PERSONAJE (40)
        this.jugador = this.physics.add.sprite(400, 300, "jugador", BASE_PERSONAJE);
        this.jugador.setScale(3);
        this.jugador.setCollideWorldBounds(true);

        this.teclas = this.input.keyboard.createCursorKeys();

        const direcciones = [
            { nombre: "arriba", col: 0 },
            { nombre: "arriba-derecha", col: 1 },
            { nombre: "derecha", col: 2 },
            { nombre: "abajo-derecha", col: 3 },
            { nombre: "abajo", col: 4 },
            { nombre: "abajo-izquierda", col: 5 },
            { nombre: "izquierda", col: 6 },
            { nombre: "arriba-izquierda", col: 7 }
        ];

        this.frameReposo = {};

        direcciones.forEach(({ nombre, col }) => {
            const frameBase = BASE_PERSONAJE + col;
            this.frameReposo[nombre] = frameBase;

            this.anims.create({
                key: nombre,
                frames: this.anims.generateFrameNumbers("jugador", {
                    frames: [frameBase, frameBase + 8, frameBase + 16]
                }),
                frameRate: 8,
                repeat: -1
            });
        });

        this.ultimaDireccion = "abajo";
    }

    update() {
        let dx = 0;
        let dy = 0;

        if (this.teclas.left.isDown) dx -= 1;
        if (this.teclas.right.isDown) dx += 1;
        if (this.teclas.up.isDown) dy -= 1;
        if (this.teclas.down.isDown) dy += 1;

        let vx = dx;
        let vy = dy;

        if (vx !== 0 && vy !== 0) {
            vx *= Math.SQRT1_2;
            vy *= Math.SQRT1_2;
        }

        this.jugador.setVelocity(vx * SPEED_PLAYER, vy * SPEED_PLAYER);

        let animacion = null;
        if (dx === 0 && dy === -1) animacion = "arriba";
        else if (dx === 1 && dy === -1) animacion = "arriba-derecha";
        else if (dx === 1 && dy === 0) animacion = "derecha";
        else if (dx === 1 && dy === 1) animacion = "abajo-derecha";
        else if (dx === 0 && dy === 1) animacion = "abajo";
        else if (dx === -1 && dy === 1) animacion = "abajo-izquierda";
        else if (dx === -1 && dy === 0) animacion = "izquierda";
        else if (dx === -1 && dy === -1) animacion = "arriba-izquierda";

        if (animacion) {
            this.ultimaDireccion = animacion;
            this.jugador.anims.play(animacion, true);
        } else {
            this.jugador.anims.stop();
            this.jugador.setFrame(this.frameReposo[this.ultimaDireccion]);
        }
    }
}

new Phaser.Game({
    type: Phaser.AUTO,
    width: window.innerWidth,
    height: 600,
    backgroundColor: "#5b0062",
    parent: "juego",
    pixelArt: true,
    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH
    },
    physics: {
        default: "arcade",
        arcade: {
            gravity: { y: 0 },
            debug: false
        }
    },
    scene: Escena
});
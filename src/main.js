// import Phaser from "phaser";

// const SPEED_PLAYER = 200;
// const BASE_PERSONAJE = 40; // 40 = gorra celeste (8 = blanco/lila, 72 = naranja)

// class Escena extends Phaser.Scene {

//     preload() {
//         this.load.spritesheet("jugador", "./src/assets/spritesPersonaje/personajeNuevo.png", {
//             frameWidth: 16,
//             frameHeight: 24,
//             margin: 0,
//             spacing: 0
//         });
//     }

//     create() {
//         // Inicia mirando hacia abajo en su skin (frame 44) o cambia a BASE_PERSONAJE (40)
//         this.jugador = this.physics.add.sprite(400, 300, "jugador", BASE_PERSONAJE);
//         this.jugador.setScale(3);
//         this.jugador.setCollideWorldBounds(true);

//         this.teclas = this.input.keyboard.createCursorKeys();

//         const direcciones = [
//             { nombre: "arriba", col: 0 },
//             { nombre: "arriba-derecha", col: 1 },
//             { nombre: "derecha", col: 2 },
//             { nombre: "abajo-derecha", col: 3 },
//             { nombre: "abajo", col: 4 },
//             { nombre: "abajo-izquierda", col: 5 },
//             { nombre: "izquierda", col: 6 },
//             { nombre: "arriba-izquierda", col: 7 }
//         ];

//         this.frameReposo = {};

//         direcciones.forEach(({ nombre, col }) => {
//             const frameBase = BASE_PERSONAJE + col;
//             this.frameReposo[nombre] = frameBase;

//             this.anims.create({
//                 key: nombre,
//                 frames: this.anims.generateFrameNumbers("jugador", {
//                     frames: [frameBase, frameBase + 8, frameBase + 16]
//                 }),
//                 frameRate: 8,
//                 repeat: -1
//             });
//         });

//         this.ultimaDireccion = "abajo";


//         // Dentro de create(), suponiendo que ya tienes this.jugador y SPEED_PLAYER:
//         this.input.addPointer(2); // Permite varios dedos a la vez

//         this.toqueDir = { izquierda: false, derecha: false, arriba: false, abajo: false };

//         const crearBoton = (x, y, etiqueta, clave) => {
//             const btn = this.add.rectangle(x, y, 48, 48, 0xffffff, 0.25)
//                 .setScrollFactor(0)
//                 .setInteractive();

//             this.add.text(x, y, etiqueta, { fontSize: "16px", color: "#fff" })
//                 .setOrigin(0.5)
//                 .setScrollFactor(0);

//             btn.on("pointerdown", () => { this.toqueDir[clave] = true; });
//             btn.on("pointerup", () => { this.toqueDir[clave] = false; });
//             btn.on("pointerout", () => { this.toqueDir[clave] = false; });
//         };

//         // Esquina inferior izquierda
//         crearBoton(80, 500, "←", "izquierda");
//         crearBoton(180, 500, "→", "derecha");
//         crearBoton(130, 450, "↑", "arriba");
//         crearBoton(130, 550, "↓", "abajo");
//     }

//     update() {
//         let dx = 0;
//         let dy = 0;

//         if (this.teclas.left.isDown || this.toqueDir?.izquierda) dx -= 1;
//         if (this.teclas.right.isDown || this.toqueDir?.derecha) dx += 1;
//         if (this.teclas.up.isDown || this.toqueDir?.arriba) dy -= 1;
//         if (this.teclas.down.isDown || this.toqueDir?.abajo) dy += 1;

//         let vx = dx;
//         let vy = dy;

//         if (vx !== 0 && vy !== 0) {
//             vx *= Math.SQRT1_2;
//             vy *= Math.SQRT1_2;
//         }

//         this.jugador.setVelocity(vx * SPEED_PLAYER, vy * SPEED_PLAYER);

//         let animacion = null;
//         if (dx === 0 && dy === -1) animacion = "arriba";
//         else if (dx === 1 && dy === -1) animacion = "arriba-derecha";
//         else if (dx === 1 && dy === 0) animacion = "derecha";
//         else if (dx === 1 && dy === 1) animacion = "abajo-derecha";
//         else if (dx === 0 && dy === 1) animacion = "abajo";
//         else if (dx === -1 && dy === 1) animacion = "abajo-izquierda";
//         else if (dx === -1 && dy === 0) animacion = "izquierda";
//         else if (dx === -1 && dy === -1) animacion = "arriba-izquierda";

//         if (animacion) {
//             this.ultimaDireccion = animacion;
//             this.jugador.anims.play(animacion, true);
//         } else {
//             this.jugador.anims.stop();
//             this.jugador.setFrame(this.frameReposo[this.ultimaDireccion]);
//         }
//     }
// }

// new Phaser.Game({
//     type: Phaser.AUTO,
//     width: window.innerWidth,
//     height: 600,
//     backgroundColor: "#5b0062",
//     parent: "juego",
//     pixelArt: true,
//     scale: {
//         mode: Phaser.Scale.FIT,
//         autoCenter: Phaser.Scale.CENTER_BOTH
//     },
//     physics: {
//         default: "arcade",
//         arcade: {
//             gravity: { y: 0 },
//             debug: false
//         }
//     },
//     scene: Escena
// });



import Phaser from "phaser";

const SPEED_PLAYER = 200;
const BASE_PERSONAJE = 40;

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

        // --- JOYSTICK VIRTUAL ---
        this.input.addPointer(2);
        this.joyPos = { x: 110, y: 490 };
        this.joyRadio = 55;
        this.joyVector = { x: 0, y: 0 };
        this.joyPunteroId = null;

        this.joyBase = this.add.circle(this.joyPos.x, this.joyPos.y, this.joyRadio, 0xffffff, 0.2)
            .setScrollFactor(0)
            .setDepth(100);

        this.joyThumb = this.add.circle(this.joyPos.x, this.joyPos.y, 24, 0xffffff, 0.55)
            .setScrollFactor(0)
            .setDepth(101);

        this.input.on("pointerdown", (pointer) => {
            const dist = Phaser.Math.Distance.Between(pointer.x, pointer.y, this.joyPos.x, this.joyPos.y);
            if (dist <= this.joyRadio * 1.4 && this.joyPunteroId === null) {
                this.joyPunteroId = pointer.id;
                this.actualizarJoystick(pointer);
            }
        });

        this.input.on("pointermove", (pointer) => {
            if (pointer.id === this.joyPunteroId && pointer.isDown) {
                this.actualizarJoystick(pointer);
            }
        });

        this.input.on("pointerup", (pointer) => {
            if (pointer.id === this.joyPunteroId) {
                this.joyPunteroId = null;
                this.joyVector = { x: 0, y: 0 };
                this.joyThumb.setPosition(this.joyPos.x, this.joyPos.y);
            }
        });
    }

    actualizarJoystick(pointer) {
        const dx = pointer.x - this.joyPos.x;
        const dy = pointer.y - this.joyPos.y;
        const dist = Math.hypot(dx, dy);
        const clampDist = Math.min(dist, this.joyRadio);
        const angulo = Math.atan2(dy, dx);

        this.joyThumb.setPosition(
            this.joyPos.x + Math.cos(angulo) * clampDist,
            this.joyPos.y + Math.sin(angulo) * clampDist
        );

        // Zona muerta pequeña (15 %) para evitar movimientos involuntarios
        if (dist < this.joyRadio * 0.15) {
            this.joyVector = { x: 0, y: 0 };
        } else {
            this.joyVector = {
                x: Math.cos(angulo) * (clampDist / this.joyRadio),
                y: Math.sin(angulo) * (clampDist / this.joyRadio)
            };
        }
    }

    update() {
        let vx = 0;
        let vy = 0;

        // Prioridad al joystick si se está arrastrando; si no, teclado
        if (this.joyVector.x !== 0 || this.joyVector.y !== 0) {
            vx = this.joyVector.x;
            vy = this.joyVector.y;
        } else {
            if (this.teclas.left.isDown) vx -= 1;
            if (this.teclas.right.isDown) vx += 1;
            if (this.teclas.up.isDown) vy -= 1;
            if (this.teclas.down.isDown) vy += 1;

            if (vx !== 0 && vy !== 0) {
                vx *= Math.SQRT1_2;
                vy *= Math.SQRT1_2;
            }
        }

        this.jugador.setVelocity(vx * SPEED_PLAYER, vy * SPEED_PLAYER);

        // Convertir el vector continuo a una de las 8 direcciones
        let animacion = null;
        if (vx !== 0 || vy !== 0) {
            const deg = Phaser.Math.RadToDeg(Math.atan2(vy, vx)); // -180 a 180
            if (deg >= -22.5 && deg < 22.5) animacion = "derecha";
            else if (deg >= 22.5 && deg < 67.5) animacion = "abajo-derecha";
            else if (deg >= 67.5 && deg < 112.5) animacion = "abajo";
            else if (deg >= 112.5 && deg < 157.5) animacion = "abajo-izquierda";
            else if (deg >= 157.5 || deg < -157.5) animacion = "izquierda";
            else if (deg >= -157.5 && deg < -112.5) animacion = "arriba-izquierda";
            else if (deg >= -112.5 && deg < -67.5) animacion = "arriba";
            else if (deg >= -67.5 && deg < -22.5) animacion = "arriba-derecha";
        }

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
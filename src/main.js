import Phaser from "phaser";

const SPEED_PLAYER = 10;

class Escena extends Phaser.Scene {

  create() {
    this.jugador = this.add.rectangle(400, 300, 40, 40, 0x00ff99);
    this.teclas = this.input.keyboard.createCursorKeys();
  }

  update() {
    if (this.teclas.left.isDown) this.jugador.x -= SPEED_PLAYER;
    if (this.teclas.right.isDown) this.jugador.x += SPEED_PLAYER;
    if (this.teclas.up.isDown) this.jugador.y -= SPEED_PLAYER;
    if (this.teclas.down.isDown) this.jugador.y += SPEED_PLAYER;
  }
}

new Phaser.Game({
  type: Phaser.AUTO,
  width: 800,
  height: 600,
  parent: "juego",
  scene: Escena,
});

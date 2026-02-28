// ================= VARIÁVEIS GLOBAIS =================
let player, platforms, cursors, coins;
let score = 0;
let scoreText, velocityText, timerText;
let level = 1;
let startTime;
let username;
let gameInstance;
let core;

const levels = {
    1: { gravity: 800, coins: 5 },
    2: { gravity: 800, coins: 7 },
    3: { gravity: 800, coins: 7 },
    4: { gravity: 800, coins: 8 },
    5: { gravity: 1000, coins: 8 },
    6: { gravity: 1000, coins: 10 },
    7: { gravity: -800, coins: 6 },
    8: { gravity: -800, coins: 6 },
    9: { gravity: 800, coins: 12, timer: 60 },
    10:{ gravity: 800, coins: 0, boss:true }
};

// ================= INICIAR JOGO =================
function startGame(){
    username = document.getElementById("username").value;
    if(!username){ alert("Digite seu nome!"); return; }

    localStorage.setItem("fisicaUser", username);

    document.getElementById("menu-card").style.display="none";
    document.getElementById("game").style.display="block";

    initGame();
}

function initGame(){

    if(gameInstance){
        gameInstance.destroy(true);
    }

    score = 0;

    const config={
        type: Phaser.AUTO,
        width: 900,
        height: 500,
        parent:"game",
        physics:{
            default:"arcade",
            arcade:{ gravity:{y:800}, debug:false }
        },
        scene:{ preload, create, update }
    };

    gameInstance = new Phaser.Game(config);
}

// ================= PRELOAD =================
function preload(){
    this.load.image("ground","https://labs.phaser.io/assets/sprites/platform.png");
    this.load.image("coin","https://labs.phaser.io/assets/sprites/gold_1.png");
    this.load.image("player","https://labs.phaser.io/assets/sprites/phaser-dude.png");
    this.load.image("core","https://labs.phaser.io/assets/sprites/roundbox.png");

    this.load.audio("jump","https://labs.phaser.io/assets/audio/SoundEffects/jump.mp3");
    this.load.audio("coinSound","https://labs.phaser.io/assets/audio/SoundEffects/p-ping.mp3");
    this.load.audio("gameover","https://labs.phaser.io/assets/audio/SoundEffects/gameover.mp3");
}

// ================= CREATE =================
function create(data){

    if(data && data.level) level = data.level;
    startTime = this.time.now;

    platforms = this.physics.add.staticGroup();
    platforms.create(450,480,"ground").setScale(2).refreshBody();

    if([2,3,4,5,6].includes(level)){
        platforms.create(700,350,"ground");
        platforms.create(300,300,"ground");
        platforms.create(500,200,"ground");
    }

    if([7,8].includes(level)){
        platforms.create(450,20,"ground").setScale(2).refreshBody();
        platforms.create(250,120,"ground");
        platforms.create(650,150,"ground");
    }

    // Player
    player = this.physics.add.sprite(100,300,"player");
    player.setBounce(0.2);
    player.setCollideWorldBounds(true);
    player.body.setGravityY(levels[level].gravity);

    this.physics.add.collider(player, platforms);

    cursors = this.input.keyboard.createCursorKeys();

    // Câmera segue o jogador
    this.cameras.main.startFollow(player);

    // Moedas
    if(levels[level].coins > 0){
        coins = this.physics.add.group({
            key:"coin",
            repeat:levels[level].coins-1,
            setXY:{x:150,y:0,stepX:120}
        });

        coins.children.iterate(function(child){
            child.setBounceY(Phaser.Math.FloatBetween(0.3,0.6));
        });

        this.physics.add.collider(coins, platforms);
        this.physics.add.overlap(player, coins, collectCoin, null, this);
    }

    // HUD
    scoreText = this.add.text(16,16,"Pontuação: 0",{fontSize:"22px",fill:"#fff"}).setScrollFactor(0);
    velocityText = this.add.text(16,45,"Velocidade: 0",{fontSize:"18px",fill:"#0f0"}).setScrollFactor(0);
    timerText = this.add.text(16,70,"Tempo: 0",{fontSize:"18px",fill:"#ff0"}).setScrollFactor(0);

    // Boss
    if(levels[level].boss){
        core = this.physics.add.sprite(450,250,"core");
        core.body.setImmovable(true);
        core.body.allowGravity=false;
    }

    jumpSound = this.sound.add("jump");
    coinSound = this.sound.add("coinSound");
    gameoverSound = this.sound.add("gameover");
}

// ================= UPDATE =================
function update(){

    if(!player) return;

    if (cursors.left.isDown){
        player.x -= 5;
    }

    if (cursors.right.isDown){
        player.x += 5;
    }

    if (Phaser.Input.Keyboard.JustDown(cursors.up)){
        player.y -= 50;
    }
}
    // Pulo corrigido
    if(Phaser.Input.Keyboard.JustDown(cursors.up)){
        if((player.body.touching.down && player.body.gravity.y > 0) ||
           (player.body.touching.up && player.body.gravity.y < 0)){
            player.setVelocityY(levels[level].gravity>0 ? -500 : 500);
            jumpSound.play();
        }
    }

    velocityText.setText("Velocidade: "+Math.round(player.body.velocity.x));
    let elapsed = Math.floor((this.time.now-startTime)/1000);
    timerText.setText("Tempo: "+elapsed);

    // Boss gravidade
    if(level===10 && core){
        let dx = core.x - player.x;
        let dy = core.y - player.y;
        let distance = Phaser.Math.Distance.Between(player.x,player.y,core.x,core.y);

        let force = Phaser.Math.Clamp(2000/distance, 50, 400);

        player.setAcceleration(dx/distance*force, dy/distance*force);

        if(distance < 30){
            endGame.call(this,true);
        }
    } else {
        player.setAcceleration(0);
    }

    checkLevelComplete.call(this);


// ================= MOEDAS =================
function collectCoin(player,coin){
    coin.disableBody(true,true);
    score += 10;
    scoreText.setText("Pontuação: "+score);
    coinSound.play();
}

// ================= PROGRESSÃO =================
function checkLevelComplete(){
    if(coins && coins.countActive() === 0){
        nextLevel.call(this);
    }
}

function nextLevel(){
    this.add.text(300,200,"FASE COMPLETA!", { fontSize:"40px", fill:"#0f0" });
    if(level < 10){
        level++;
        this.scene.restart({ level: level });
    } else {
        endGame.call(this,true);
    }
}

// ================= GAME OVER =================
function endGame(victory){
    this.physics.pause();
    player.setTint(victory?0x00ff00:0xff0000);
    this.add.text(300,200,victory?"PARABÉNS!":"FIM DE JOGO",{fontSize:"40px",fill:"#fff"});
    gameoverSound.play();
}



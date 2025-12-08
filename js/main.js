// 메인 게임 루프 및 게임 제어

// 캔버스 초기화
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const particlesCanvas = document.getElementById('particles');
const pCtx = particlesCanvas.getContext('2d');

let scale = 1;

function resizeCanvas() {
    const container = document.getElementById('gameContainer');
    const rect = container.getBoundingClientRect();
    
    canvas.width = baseWidth;
    canvas.height = baseHeight;
    particlesCanvas.width = baseWidth;
    particlesCanvas.height = baseHeight;
    
    scale = Math.min(rect.width / baseWidth, rect.height / baseHeight);
}

// 게임 객체
const player = new Player();
let enemies = [];
let powerUps = [];
let particles = [];
let stars = [];
let boss = null;
let enemySpawnTimer = 0;
let powerUpSpawnTimer = 0;

// 별 생성
for (let i = 0; i < 100; i++) {
    stars.push(new Star());
}

// 게임 시작
function startGame() {
    document.getElementById('startScreen').classList.add('hidden');
    
    if (gameState.isMobile) {
        document.getElementById('mobileControls').classList.remove('hidden');
    }
    
    document.getElementById('pauseButton').classList.remove('hidden');
    document.getElementById('shopButton').classList.remove('hidden');
    
    gameState.running = true;
    gameState.paused = false;
    gameState.score = 0;
    gameState.level = 1;
    gameState.lastBossLevel = 0;
    
    const difficulty = difficultySettings[gameState.difficulty];
    gameState.lives = difficulty.playerLives;
    
    enemies = [];
    powerUps = [];
    particles = [];
    boss = null;
    gameState.bossActive = false;
    player.bullets = [];
    player.x = canvas.width / 2 - player.width / 2;
    player.y = canvas.height - 100;
    player.speed = difficulty.playerSpeed * (1 + gameState.upgrades.speed * 0.2);
    player.invincible = 120;
    updateScore();
    updateLives();
    updateCoins();
    updateWeaponDisplay();
    updateSoundButton();
    gameLoop();
}

// 게임 종료
function endGame() {
    gameState.running = false;
    gameState.paused = false;
    
    if (gameState.isMobile) {
        document.getElementById('mobileControls').classList.add('hidden');
    }
    
    document.getElementById('pauseButton').classList.add('hidden');
    document.getElementById('shopButton').classList.add('hidden');
    document.getElementById('pauseScreen').classList.add('hidden');
    document.getElementById('shopScreen').classList.add('hidden');

    if (gameState.score > gameState.highScore) {
        gameState.highScore = gameState.score;
        localStorage.setItem('highScore', gameState.highScore);
    }

    document.getElementById('finalScore').textContent = gameState.score;
    document.getElementById('highScore').textContent = gameState.highScore;
    document.getElementById('gameOver').classList.remove('hidden');
}

// 게임 재시작
function restartGame() {
    document.getElementById('gameOver').classList.add('hidden');
    startGame();
}

// 일시정지 토글
function togglePause() {
    if (!gameState.running) return;
    
    gameState.paused = !gameState.paused;
    
    if (gameState.paused) {
        document.getElementById('pauseScreen').classList.remove('hidden');
        document.getElementById('pauseButton').textContent = '▶️';
    } else {
        document.getElementById('pauseScreen').classList.add('hidden');
        document.getElementById('pauseButton').textContent = '⏸️';
        gameLoop();
    }
}

// 게임 종료 (메인으로)
function quitGame() {
    gameState.running = false;
    gameState.paused = false;
    document.getElementById('pauseScreen').classList.add('hidden');
    document.getElementById('pauseButton').classList.add('hidden');
    
    if (gameState.isMobile) {
        document.getElementById('mobileControls').classList.add('hidden');
    }
    
    document.getElementById('startScreen').classList.remove('hidden');
}

// 게임 루프
function gameLoop() {
    if (!gameState.running || gameState.paused) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    pCtx.clearRect(0, 0, particlesCanvas.width, particlesCanvas.height);

    stars.forEach(star => {
        star.update();
        star.draw();
    });

    player.update();
    player.draw();

    // 보스 스폰 체크
    if (gameState.level % 5 === 0 && gameState.level > 0 && !gameState.bossActive && !boss && gameState.level > gameState.lastBossLevel) {
        const bossType = Math.floor(Math.random() * 3) + 1;
        boss = new Boss(gameState.level, bossType);
        gameState.bossActive = true;
        gameState.lastBossLevel = gameState.level;
        enemies = [];
    }

    // 보스 업데이트
    if (boss) {
        boss.update();
        boss.draw();

        player.bullets = player.bullets.filter(bullet => {
            if (checkCollision(bullet, boss)) {
                if (boss.hit(bullet.damage)) {
                    boss = null;
                    gameState.bossActive = false;
                }
                return bullet.piercing;
            }
            return true;
        });

        if (boss && checkCollision(boss, player)) {
            player.hit();
        }
    }

    // 적 생성 (보스가 없을 때만)
    if (!gameState.bossActive) {
        enemySpawnTimer++;
        const difficulty = difficultySettings[gameState.difficulty];
        const spawnRate = Math.max(30, difficulty.enemySpawnRate - gameState.level * 10);
        if (enemySpawnTimer > spawnRate) {
            const x = Math.random() * (canvas.width - 60);
            const type = Math.min(4, Math.floor(Math.random() * (gameState.level + 1)) + 1);
            enemies.push(new Enemy(x, -50, type));
            enemySpawnTimer = 0;
        }
    }

    // 파워업 생성
    powerUpSpawnTimer++;
    if (powerUpSpawnTimer > 600) {
        powerUps.push(new PowerUp(Math.random() * (canvas.width - 30), -30));
        powerUpSpawnTimer = 0;
    }

    // 적 업데이트
    enemies = enemies.filter(enemy => {
        enemy.update();
        enemy.draw();

        let enemyDestroyed = false;
        player.bullets = player.bullets.filter(bullet => {
            if (checkCollision(bullet, enemy)) {
                if (enemy.hit(bullet.damage)) {
                    enemyDestroyed = true;
                }
                return bullet.piercing;
            }
            return true;
        });

        if (enemyDestroyed) {
            return false;
        }

        if (checkCollision(enemy, player)) {
            player.hit();
            return false;
        }

        return enemy.y < canvas.height + 50;
    });

    // 파워업 업데이트
    powerUps = powerUps.filter(powerUp => {
        powerUp.update();
        powerUp.draw();

        if (checkCollision(powerUp, player)) {
            const maxLives = difficultySettings[gameState.difficulty].playerLives;
            gameState.lives = Math.min(maxLives, gameState.lives + 1);
            updateLives();
            playSound('powerup');
            createExplosion(powerUp.x, powerUp.y, '#ffff00');
            return false;
        }

        return powerUp.y < canvas.height;
    });

    // 파티클 업데이트
    particles = particles.filter(particle => {
        particle.update();
        particle.draw();
        return particle.life > 0;
    });

    requestAnimationFrame(gameLoop);
}

// 초기화
resizeCanvas();
window.addEventListener('resize', resizeCanvas);
setupKeyboardControls();
setupTouchControls();

document.getElementById('highScore').textContent = gameState.highScore;
updateSoundButton();
setDifficulty(gameState.difficulty);

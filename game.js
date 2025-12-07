const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const particlesCanvas = document.getElementById('particles');
const pCtx = particlesCanvas.getContext('2d');

// 반응형 캔버스 크기 설정
let baseWidth = 800;
let baseHeight = 600;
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

resizeCanvas();
window.addEventListener('resize', resizeCanvas);

// 게임 상태
let gameState = {
    running: false,
    paused: false,
    score: 0,
    level: 1,
    lives: 3,
    highScore: localStorage.getItem('highScore') || 0,
    isMobile: /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent),
    soundEnabled: localStorage.getItem('soundEnabled') !== 'false',
    difficulty: localStorage.getItem('difficulty') || 'normal',
    coins: parseInt(localStorage.getItem('coins')) || 0,
    weaponType: localStorage.getItem('weaponType') || 'basic',
    upgrades: {
        speed: parseInt(localStorage.getItem('upgrade_speed')) || 0,
        firerate: parseInt(localStorage.getItem('upgrade_firerate')) || 0,
        damage: parseInt(localStorage.getItem('upgrade_damage')) || 0
    },
    ownedWeapons: JSON.parse(localStorage.getItem('ownedWeapons') || '["basic"]')
};

// 난이도 설정
const difficultySettings = {
    easy: {
        playerSpeed: 9,
        playerLives: 5,
        enemySpeedMultiplier: 0.7,
        enemySpawnRate: 150,
        enemyShootRate: 1.5,
        scoreMultiplier: 0.8
    },
    normal: {
        playerSpeed: 7,
        playerLives: 3,
        enemySpeedMultiplier: 1,
        enemySpawnRate: 120,
        enemyShootRate: 1,
        scoreMultiplier: 1
    },
    hard: {
        playerSpeed: 6,
        playerLives: 2,
        enemySpeedMultiplier: 1.4,
        enemySpawnRate: 90,
        enemyShootRate: 0.7,
        scoreMultiplier: 1.5
    }
};

// 모바일 터치 컨트롤
let touchControls = {
    joystick: { active: false, x: 0, y: 0, startX: 0, startY: 0 },
    shoot: false
};

// 키보드 입력
const keys = {};
document.addEventListener('keydown', (e) => {
    keys[e.key] = true;
    if (e.key === ' ' && gameState.running && !gameState.paused) {
        e.preventDefault();
        player.shoot();
    }
    // P 키로 일시정지
    if (e.key === 'p' || e.key === 'P') {
        if (gameState.running) {
            togglePause();
        }
    }
    // M 키로 사운드 토글
    if (e.key === 'm' || e.key === 'M') {
        toggleSound();
    }
});
document.addEventListener('keyup', (e) => {
    keys[e.key] = false;
});

// 조이스틱 터치 이벤트
const joystick = document.getElementById('joystick');
const joystickInner = document.getElementById('joystickInner');

joystick.addEventListener('touchstart', (e) => {
    e.preventDefault();
    const touch = e.touches[0];
    const rect = joystick.getBoundingClientRect();
    touchControls.joystick.active = true;
    touchControls.joystick.startX = rect.left + rect.width / 2;
    touchControls.joystick.startY = rect.top + rect.height / 2;
});

joystick.addEventListener('touchmove', (e) => {
    e.preventDefault();
    if (!touchControls.joystick.active) return;
    
    const touch = e.touches[0];
    const deltaX = touch.clientX - touchControls.joystick.startX;
    const deltaY = touch.clientY - touchControls.joystick.startY;
    
    const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
    const maxDistance = 35;
    
    if (distance > maxDistance) {
        const angle = Math.atan2(deltaY, deltaX);
        touchControls.joystick.x = Math.cos(angle) * maxDistance;
        touchControls.joystick.y = Math.sin(angle) * maxDistance;
    } else {
        touchControls.joystick.x = deltaX;
        touchControls.joystick.y = deltaY;
    }
    
    joystickInner.style.transform = `translate(calc(-50% + ${touchControls.joystick.x}px), calc(-50% + ${touchControls.joystick.y}px))`;
});

joystick.addEventListener('touchend', (e) => {
    e.preventDefault();
    touchControls.joystick.active = false;
    touchControls.joystick.x = 0;
    touchControls.joystick.y = 0;
    joystickInner.style.transform = 'translate(-50%, -50%)';
});

// 발사 버튼 터치 이벤트
const shootButton = document.getElementById('shootButton');

shootButton.addEventListener('touchstart', (e) => {
    e.preventDefault();
    touchControls.shoot = true;
});

shootButton.addEventListener('touchend', (e) => {
    e.preventDefault();
    touchControls.shoot = false;
});

// U 키로 샵 열기
document.addEventListener('keydown', (e) => {
    if ((e.key === 'u' || e.key === 'U') && gameState.running && !document.getElementById('shopScreen').classList.contains('hidden') === false) {
        toggleShop();
    }
}, { once: false });

// 플레이어 클래스
class Player {
    constructor() {
        this.width = 50;
        this.height = 50;
        this.x = canvas.width / 2 - this.width / 2;
        this.y = canvas.height - 100;
        this.speed = difficultySettings[gameState.difficulty].playerSpeed;
        this.bullets = [];
        this.shootCooldown = 0;
        this.invincible = 0;
    }

    draw() {
        // 무적 상태면 깜빡임
        if (this.invincible > 0 && Math.floor(Date.now() / 100) % 2 === 0) {
            return;
        }

        // 우주선 몸체
        ctx.fillStyle = '#00ffff';
        ctx.beginPath();
        ctx.moveTo(this.x + this.width / 2, this.y);
        ctx.lineTo(this.x, this.y + this.height);
        ctx.lineTo(this.x + this.width / 2, this.y + this.height - 10);
        ctx.lineTo(this.x + this.width, this.y + this.height);
        ctx.closePath();
        ctx.fill();

        // 엔진 불꽃
        ctx.fillStyle = '#ff6600';
        ctx.fillRect(this.x + 15, this.y + this.height, 8, 10);
        ctx.fillRect(this.x + 27, this.y + this.height, 8, 10);

        // 윙
        ctx.fillStyle = '#0088ff';
        ctx.fillRect(this.x - 10, this.y + 30, 10, 20);
        ctx.fillRect(this.x + this.width, this.y + 30, 10, 20);
    }

    update() {
        // 키보드 이동
        if (keys['ArrowLeft'] && this.x > 0) {
            this.x -= this.speed;
        }
        if (keys['ArrowRight'] && this.x < canvas.width - this.width) {
            this.x += this.speed;
        }
        if (keys['ArrowUp'] && this.y > 0) {
            this.y -= this.speed;
        }
        if (keys['ArrowDown'] && this.y < canvas.height - this.height - 20) {
            this.y += this.speed;
        }

        // 터치 조이스틱 이동
        if (touchControls.joystick.active) {
            const moveSpeed = this.speed * 0.8;
            this.x += (touchControls.joystick.x / 35) * moveSpeed;
            this.y += (touchControls.joystick.y / 35) * moveSpeed;
            
            // 경계 체크
            this.x = Math.max(0, Math.min(canvas.width - this.width, this.x));
            this.y = Math.max(0, Math.min(canvas.height - this.height - 20, this.y));
        }

        // 터치 발사
        if (touchControls.shoot && this.shootCooldown === 0) {
            this.shoot();
        }

        if (this.shootCooldown > 0) this.shootCooldown--;
        if (this.invincible > 0) this.invincible--;

        // 총알 업데이트
        this.bullets = this.bullets.filter(bullet => {
            bullet.update();
            bullet.draw();
            return bullet.y > 0;
        });
    }

    shoot() {
        const firerateMod = 1 - (gameState.upgrades.firerate * 0.25);
        const cooldown = Math.max(3, Math.floor(10 * firerateMod));
        
        if (this.shootCooldown === 0) {
            const weaponType = gameState.weaponType;
            const centerX = this.x + this.width / 2;
            const topY = this.y;
            
            if (weaponType === 'basic') {
                this.bullets.push(new Bullet(centerX - 2, topY, -10, '#00ffff', 'basic'));
            } else if (weaponType === 'double') {
                this.bullets.push(new Bullet(centerX - 10, topY, -10, '#ff00ff', 'double'));
                this.bullets.push(new Bullet(centerX + 6, topY, -10, '#ff00ff', 'double'));
            } else if (weaponType === 'laser') {
                this.bullets.push(new Bullet(centerX - 3, topY, -15, '#ffff00', 'laser'));
            } else if (weaponType === 'triple') {
                this.bullets.push(new Bullet(centerX - 2, topY, -10, '#ff6600', 'triple'));
                this.bullets.push(new Bullet(centerX - 10, topY - 5, -10, '#ff6600', 'triple', -0.3));
                this.bullets.push(new Bullet(centerX + 6, topY - 5, -10, '#ff6600', 'triple', 0.3));
            }
            
            this.shootCooldown = cooldown;
            playSound('shoot');
        }
    }

    hit() {
        if (this.invincible === 0) {
            gameState.lives--;
            this.invincible = 120;
            updateLives();
            playSound('hit');
            createExplosion(this.x + this.width / 2, this.y + this.height / 2, '#00ffff');

            if (gameState.lives <= 0) {
                endGame();
            }
        }
    }
}

// 총알 클래스
class Bullet {
    constructor(x, y, speedY, color = '#00ffff', type = 'basic', angleOffset = 0) {
        this.x = x;
        this.y = y;
        this.width = type === 'laser' ? 6 : 4;
        this.height = type === 'laser' ? 20 : 15;
        this.speedY = speedY;
        this.speedX = angleOffset * 5;
        this.color = color;
        this.type = type;
        this.damage = 1 + (gameState.upgrades.damage * 0.3);
        this.piercing = type === 'laser';
    }

    draw() {
        ctx.fillStyle = this.color;
        ctx.shadowBlur = this.type === 'laser' ? 15 : 10;
        ctx.shadowColor = this.color;
        
        if (this.type === 'laser') {
            ctx.fillRect(this.x - 1, this.y, this.width + 2, this.height);
        } else {
            ctx.fillRect(this.x, this.y, this.width, this.height);
        }
        
        ctx.shadowBlur = 0;
    }

    update() {
        this.y += this.speedY;
        this.x += this.speedX;
    }
}

// 적 클래스
class Enemy {
    constructor(x, y, type = 1) {
        this.type = type;
        this.width = 40 + type * 10;
        this.height = 40 + type * 10;
        this.x = x;
        this.y = y;
        const difficulty = difficultySettings[gameState.difficulty];
        this.speed = (1 + type * 0.3) * difficulty.enemySpeedMultiplier;
        this.health = type;
        this.maxHealth = type;
        this.shootCooldown = Math.random() * 100 * difficulty.enemyShootRate;
        this.bullets = [];
        this.angle = 0;
    }

    draw() {
        this.angle += 0.05;

        // 적 타입별 색상
        const colors = ['#ff0055', '#ff6600', '#ffaa00', '#ff00ff'];
        const color = colors[this.type - 1] || '#ff0055';

        ctx.save();
        ctx.translate(this.x + this.width / 2, this.y + this.height / 2);
        ctx.rotate(this.angle);

        // 적 우주선
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(0, -this.height / 2);
        ctx.lineTo(-this.width / 2, this.height / 2);
        ctx.lineTo(0, this.height / 3);
        ctx.lineTo(this.width / 2, this.height / 2);
        ctx.closePath();
        ctx.fill();

        // 눈
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-8, -5, 6, 6);
        ctx.fillRect(2, -5, 6, 6);

        ctx.restore();

        // 체력 바
        if (this.health < this.maxHealth) {
            ctx.fillStyle = '#ff0000';
            ctx.fillRect(this.x, this.y - 10, this.width, 3);
            ctx.fillStyle = '#00ff00';
            ctx.fillRect(this.x, this.y - 10, this.width * (this.health / this.maxHealth), 3);
        }
    }

    update() {
        this.y += this.speed;

        // 적 총알 발사
        this.shootCooldown--;
        if (this.shootCooldown <= 0) {
            this.bullets.push(new Bullet(this.x + this.width / 2, this.y + this.height, 5, '#ff0055'));
            this.shootCooldown = 60 + Math.random() * 40;
        }

        // 총알 업데이트
        this.bullets = this.bullets.filter(bullet => {
            bullet.update();
            bullet.draw();

            // 플레이어와 충돌 체크
            if (checkCollision(bullet, player)) {
                player.hit();
                return false;
            }

            return bullet.y < canvas.height;
        });
    }

    hit(damage = 1) {
        this.health -= damage;
        if (this.health <= 0) {
            const baseScore = this.type * 100;
            const difficulty = difficultySettings[gameState.difficulty];
            gameState.score += Math.floor(baseScore * difficulty.scoreMultiplier);
            
            // 코인 드롭 (20% 확률)
            if (Math.random() < 0.2) {
                const coinAmount = this.type * 10;
                gameState.coins += coinAmount;
                updateCoins();
            }
            
            updateScore();
            createExplosion(this.x + this.width / 2, this.y + this.height / 2, '#ff6600');
            playSound('explosion');
            return true;
        }
        return false;
    }
}

// 파워업 클래스
class PowerUp {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = 30;
        this.height = 30;
        this.speed = 2;
        this.angle = 0;
    }

    draw() {
        this.angle += 0.1;
        ctx.save();
        ctx.translate(this.x + this.width / 2, this.y + this.height / 2);
        ctx.rotate(this.angle);

        ctx.fillStyle = '#ffff00';
        ctx.shadowBlur = 20;
        ctx.shadowColor = '#ffff00';
        ctx.beginPath();
        ctx.arc(0, 0, this.width / 2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ff6600';
        ctx.font = 'bold 20px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('+', 0, 0);

        ctx.restore();
        ctx.shadowBlur = 0;
    }

    update() {
        this.y += this.speed;
    }
}

// 파티클 클래스
class Particle {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.size = Math.random() * 3 + 1;
        this.speedX = (Math.random() - 0.5) * 8;
        this.speedY = (Math.random() - 0.5) * 8;
        this.color = color;
        this.life = 30;
    }

    draw() {
        pCtx.fillStyle = this.color;
        pCtx.globalAlpha = this.life / 30;
        pCtx.beginPath();
        pCtx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        pCtx.fill();
        pCtx.globalAlpha = 1;
    }

    update() {
        this.x += this.speedX;
        this.y += this.speedY;
        this.life--;
        this.size *= 0.95;
    }
}

// 별 배경
class Star {
    constructor() {
        this.x = Math.random() * particlesCanvas.width;
        this.y = Math.random() * particlesCanvas.height;
        this.size = Math.random() * 2;
        this.speed = Math.random() * 2 + 0.5;
    }

    draw() {
        pCtx.fillStyle = '#ffffff';
        pCtx.globalAlpha = 0.8;
        pCtx.fillRect(this.x, this.y, this.size, this.size);
        pCtx.globalAlpha = 1;
    }

    update() {
        this.y += this.speed;
        if (this.y > particlesCanvas.height) {
            this.y = 0;
            this.x = Math.random() * particlesCanvas.width;
        }
    }
}

// 게임 객체
const player = new Player();
let enemies = [];
let powerUps = [];
let particles = [];
let stars = [];
let enemySpawnTimer = 0;
let powerUpSpawnTimer = 0;

// 별 생성
for (let i = 0; i < 100; i++) {
    stars.push(new Star());
}

// 충돌 감지
function checkCollision(obj1, obj2) {
    return obj1.x < obj2.x + obj2.width &&
        obj1.x + obj1.width > obj2.x &&
        obj1.y < obj2.y + obj2.height &&
        obj1.y + obj1.height > obj2.y;
}

// 폭발 효과
function createExplosion(x, y, color) {
    for (let i = 0; i < 20; i++) {
        particles.push(new Particle(x, y, color));
    }
}

// 사운드 효과 (간단한 비프음)
function playSound(type) {
    if (!gameState.soundEnabled) return;
    
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    if (type === 'shoot') {
        oscillator.frequency.value = 400;
        gainNode.gain.value = 0.1;
        oscillator.start();
        oscillator.stop(audioContext.currentTime + 0.1);
    } else if (type === 'explosion') {
        oscillator.frequency.value = 100;
        gainNode.gain.value = 0.2;
        oscillator.start();
        oscillator.stop(audioContext.currentTime + 0.2);
    } else if (type === 'hit') {
        oscillator.frequency.value = 200;
        gainNode.gain.value = 0.15;
        oscillator.start();
        oscillator.stop(audioContext.currentTime + 0.15);
    } else if (type === 'powerup') {
        oscillator.frequency.value = 800;
        gainNode.gain.value = 0.1;
        oscillator.start();
        oscillator.stop(audioContext.currentTime + 0.2);
    }
}

// UI 업데이트
function updateScore() {
    document.getElementById('score').textContent = gameState.score;

    // 레벨업
    const newLevel = Math.floor(gameState.score / 1000) + 1;
    if (newLevel > gameState.level) {
        gameState.level = newLevel;
        document.getElementById('level').textContent = gameState.level;
        createExplosion(canvas.width / 2, canvas.height / 2, '#00ffff');
    }
}

function updateLives() {
    const maxHearts = difficultySettings[gameState.difficulty].playerLives;
    const hearts = '💖'.repeat(Math.max(0, gameState.lives));
    const emptyHearts = '🖤'.repeat(Math.max(0, maxHearts - gameState.lives));
    document.getElementById('lives').textContent = hearts + emptyHearts;
}

function updateCoins() {
    gameState.coins = Math.max(0, gameState.coins);
    document.getElementById('coins').textContent = gameState.coins;
    document.getElementById('shopCoins').textContent = gameState.coins;
    localStorage.setItem('coins', gameState.coins);
    
    // 코인이 있으면 표시
    if (gameState.coins > 0 && gameState.running) {
        document.querySelector('.upgrade-info').classList.remove('hidden');
    }
}

function updateWeaponDisplay() {
    const weaponNames = {
        'basic': '기본',
        'double': '더블샷',
        'laser': '레이저',
        'triple': '트리플샷'
    };
    document.getElementById('weaponType').textContent = weaponNames[gameState.weaponType] || '기본';
}

// 업그레이드 샵 토글
function toggleShop() {
    if (!gameState.running) return;
    
    gameState.paused = !gameState.paused;
    const shopScreen = document.getElementById('shopScreen');
    
    if (gameState.paused) {
        shopScreen.classList.remove('hidden');
        updateShopDisplay();
    } else {
        shopScreen.classList.add('hidden');
        gameLoop();
    }
}

// 샵 디스플레이 업데이트
function updateShopDisplay() {
    updateCoins();
    
    // 업그레이드 레벨 표시
    document.getElementById('speedLevel').textContent = gameState.upgrades.speed;
    document.getElementById('firerateLevel').textContent = gameState.upgrades.firerate;
    document.getElementById('damageLevel').textContent = gameState.upgrades.damage;
    
    // 무기 구매 버튼 상태
    updateWeaponButtons();
    updateUpgradeButtons();
}

function updateWeaponButtons() {
    const weapons = ['double', 'laser', 'triple'];
    const prices = { double: 500, laser: 800, triple: 1000 };
    
    weapons.forEach(weapon => {
        const btn = document.querySelector(`button[onclick="buyWeapon('${weapon}')"]`);
        if (gameState.ownedWeapons.includes(weapon)) {
            btn.classList.add('owned');
            btn.innerHTML = '<span class="price">보유중 ✓</span>';
            btn.disabled = false;
            btn.onclick = () => equipWeapon(weapon);
        } else {
            btn.disabled = gameState.coins < prices[weapon];
        }
    });
}

function updateUpgradeButtons() {
    const upgrades = ['speed', 'firerate', 'damage'];
    const basePrices = { speed: 300, firerate: 400, damage: 500 };
    const maxLevel = 5;
    
    upgrades.forEach(upgrade => {
        const btn = document.getElementById(`${upgrade}Upgrade`);
        const level = gameState.upgrades[upgrade];
        const price = basePrices[upgrade] * (level + 1);
        
        if (level >= maxLevel) {
            btn.disabled = true;
            btn.querySelector('.price').textContent = 'MAX';
        } else {
            btn.disabled = gameState.coins < price;
            btn.querySelector('.price').textContent = price + '💰';
        }
    });
}

// 무기 구매
function buyWeapon(weaponType) {
    const prices = { double: 500, laser: 800, triple: 1000 };
    const price = prices[weaponType];
    
    if (gameState.coins >= price && !gameState.ownedWeapons.includes(weaponType)) {
        gameState.coins -= price;
        gameState.ownedWeapons.push(weaponType);
        localStorage.setItem('ownedWeapons', JSON.stringify(gameState.ownedWeapons));
        gameState.weaponType = weaponType;
        localStorage.setItem('weaponType', weaponType);
        updateWeaponDisplay();
        updateShopDisplay();
        playSound('powerup');
    }
}

// 무기 장착
function equipWeapon(weaponType) {
    if (gameState.ownedWeapons.includes(weaponType)) {
        gameState.weaponType = weaponType;
        localStorage.setItem('weaponType', weaponType);
        updateWeaponDisplay();
        playSound('powerup');
    }
}

// 업그레이드 구매
function buyUpgrade(upgradeType) {
    const basePrices = { speed: 300, firerate: 400, damage: 500 };
    const maxLevel = 5;
    const currentLevel = gameState.upgrades[upgradeType];
    
    if (currentLevel >= maxLevel) return;
    
    const price = basePrices[upgradeType] * (currentLevel + 1);
    
    if (gameState.coins >= price) {
        gameState.coins -= price;
        gameState.upgrades[upgradeType]++;
        localStorage.setItem(`upgrade_${upgradeType}`, gameState.upgrades[upgradeType]);
        
        // 속도 업그레이드는 즉시 적용
        if (upgradeType === 'speed') {
            const baseSpeed = difficultySettings[gameState.difficulty].playerSpeed;
            player.speed = baseSpeed * (1 + gameState.upgrades.speed * 0.2);
        }
        
        updateShopDisplay();
        playSound('powerup');
    }
}

// 게임 시작
function startGame() {
    document.getElementById('startScreen').classList.add('hidden');
    
    // 모바일이면 터치 컨트롤 표시
    if (gameState.isMobile) {
        document.getElementById('mobileControls').classList.remove('hidden');
    }
    
    // 일시정지 버튼 표시
    document.getElementById('pauseButton').classList.remove('hidden');
    document.getElementById('shopButton').classList.remove('hidden');
    
    gameState.running = true;
    gameState.paused = false;
    gameState.score = 0;
    gameState.level = 1;
    
    // 난이도에 따른 체력 설정
    const difficulty = difficultySettings[gameState.difficulty];
    gameState.lives = difficulty.playerLives;
    
    enemies = [];
    powerUps = [];
    particles = [];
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
    
    // 모바일 컨트롤 숨기기
    if (gameState.isMobile) {
        document.getElementById('mobileControls').classList.add('hidden');
    }
    
    // 일시정지 버튼 숨기기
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
        gameLoop(); // 게임 루프 재개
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

// 난이도 설정
function setDifficulty(level) {
    gameState.difficulty = level;
    localStorage.setItem('difficulty', level);
    
    // 모든 버튼에서 active 제거
    document.querySelectorAll('.difficulty-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // 선택된 버튼에 active 추가
    document.getElementById(level + 'Btn').classList.add('active');
}

// 사운드 토글
function toggleSound() {
    gameState.soundEnabled = !gameState.soundEnabled;
    localStorage.setItem('soundEnabled', gameState.soundEnabled);
    updateSoundButton();
}

// 사운드 버튼 업데이트
function updateSoundButton() {
    const soundButton = document.getElementById('soundButton');
    if (gameState.soundEnabled) {
        soundButton.textContent = '🔊';
        soundButton.classList.remove('muted');
        soundButton.title = '사운드 On (M)';
    } else {
        soundButton.textContent = '🔇';
        soundButton.classList.add('muted');
        soundButton.title = '사운드 Off (M)';
    }
}

// 게임 루프
function gameLoop() {
    if (!gameState.running || gameState.paused) return;

    // 캔버스 클리어
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    pCtx.clearRect(0, 0, particlesCanvas.width, particlesCanvas.height);

    // 별 그리기
    stars.forEach(star => {
        star.update();
        star.draw();
    });

    // 플레이어 업데이트
    player.update();
    player.draw();

    // 적 생성
    enemySpawnTimer++;
    const difficulty = difficultySettings[gameState.difficulty];
    const spawnRate = Math.max(30, difficulty.enemySpawnRate - gameState.level * 10);
    if (enemySpawnTimer > spawnRate) {
        const x = Math.random() * (canvas.width - 60);
        const type = Math.min(4, Math.floor(Math.random() * (gameState.level + 1)) + 1);
        enemies.push(new Enemy(x, -50, type));
        enemySpawnTimer = 0;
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

        // 플레이어 총알과 충돌
        let enemyDestroyed = false;
        player.bullets = player.bullets.filter(bullet => {
            if (checkCollision(bullet, enemy)) {
                if (enemy.hit(bullet.damage)) {
                    enemyDestroyed = true;
                }
                // 레이저는 관통
                return bullet.piercing;
            }
            return true;
        });

        if (enemyDestroyed) {
            return false;
        }

        // 플레이어와 충돌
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

// 초기 최고 점수 표시
document.getElementById('highScore').textContent = gameState.highScore;

// 사운드 버튼 초기화
updateSoundButton();

// 난이도 버튼 초기화
setDifficulty(gameState.difficulty);
updateSoundButton();
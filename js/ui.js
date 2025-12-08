// UI 및 상점 관련 함수들

// UI 업데이트
function updateScore() {
    document.getElementById('score').textContent = gameState.score;

    const newLevel = calculateLevel(gameState.score);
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
    
    document.getElementById('speedLevel').textContent = gameState.upgrades.speed;
    document.getElementById('firerateLevel').textContent = gameState.upgrades.firerate;
    document.getElementById('damageLevel').textContent = gameState.upgrades.damage;
    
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
        
        if (upgradeType === 'speed') {
            const baseSpeed = difficultySettings[gameState.difficulty].playerSpeed;
            player.speed = baseSpeed * (1 + gameState.upgrades.speed * 0.2);
        }
        
        updateShopDisplay();
        playSound('powerup');
    }
}

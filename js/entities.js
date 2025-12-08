// 게임 엔티티 클래스들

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
        if (this.invincible > 0 && Math.floor(Date.now() / 100) % 2 === 0) {
            return;
        }

        const pixelSize = Math.floor(this.width / 8);
        const colors = {
            1: '#00ffff',
            2: '#0088ff',
            3: '#ff6600'
        };

        for (let row = 0; row < playerSprite.length; row++) {
            for (let col = 0; col < playerSprite[row].length; col++) {
                const pixel = playerSprite[row][col];
                if (pixel !== 0) {
                    ctx.fillStyle = colors[pixel];
                    ctx.fillRect(
                        this.x + col * pixelSize,
                        this.y + row * pixelSize,
                        pixelSize,
                        pixelSize
                    );
                }
            }
        }

        if (Math.floor(Date.now() / 100) % 2 === 0) {
            ctx.fillStyle = '#ffaa00';
            ctx.fillRect(this.x + pixelSize * 2, this.y + this.height, pixelSize, pixelSize);
            ctx.fillRect(this.x + pixelSize * 5, this.y + this.height, pixelSize, pixelSize);
        }
    }

    update() {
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

        if (touchControls.joystick.active) {
            const moveSpeed = this.speed * 0.8;
            this.x += (touchControls.joystick.x / 35) * moveSpeed;
            this.y += (touchControls.joystick.y / 35) * moveSpeed;
            
            this.x = Math.max(0, Math.min(canvas.width - this.width, this.x));
            this.y = Math.max(0, Math.min(canvas.height - this.height - 20, this.y));
        }

        if (touchControls.shoot && this.shootCooldown === 0) {
            this.shoot();
        }

        if (this.shootCooldown > 0) this.shootCooldown--;
        if (this.invincible > 0) this.invincible--;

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

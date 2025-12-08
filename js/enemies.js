// 적 및 보스 클래스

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
        const mainColors = ['#ff0055', '#ff6600', '#ffaa00', '#ff00ff'];
        const subColors = ['#aa0033', '#cc5500', '#dd8800', '#cc00cc'];
        const mainColor = mainColors[this.type - 1] || '#ff0055';
        const subColor = subColors[this.type - 1] || '#aa0033';

        const pixelSize = Math.floor(this.width / 8);
        const colors = {
            1: mainColor,
            2: subColor
        };

        for (let row = 0; row < enemySprite.length; row++) {
            for (let col = 0; col < enemySprite[row].length; col++) {
                const pixel = enemySprite[row][col];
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

        if (Math.floor(Date.now() / 500) % 2 === 0) {
            ctx.fillStyle = '#ff0000';
            ctx.fillRect(this.x + pixelSize * 2, this.y + pixelSize * 1, pixelSize, pixelSize);
            ctx.fillRect(this.x + pixelSize * 5, this.y + pixelSize * 1, pixelSize, pixelSize);
        }

        if (this.health < this.maxHealth) {
            ctx.fillStyle = '#ff0000';
            ctx.fillRect(this.x, this.y - 10, this.width, 3);
            ctx.fillStyle = '#00ff00';
            ctx.fillRect(this.x, this.y - 10, this.width * (this.health / this.maxHealth), 3);
        }
    }

    update() {
        this.y += this.speed;

        this.shootCooldown--;
        if (this.shootCooldown <= 0) {
            this.bullets.push(new Bullet(this.x + this.width / 2, this.y + this.height, 5, '#ff0055'));
            this.shootCooldown = 60 + Math.random() * 40;
        }

        this.bullets = this.bullets.filter(bullet => {
            bullet.update();
            bullet.draw();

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

// 보스 클래스
class Boss {
    constructor(level, type = 1) {
        this.type = type;
        this.width = 180;
        this.height = 100;
        this.x = canvas.width / 2 - this.width / 2;
        this.y = -this.height;
        
        if (type === 1) {
            this.speed = 1;
            this.health = 50 + level * 20;
            this.shootCooldown = 40;
            this.sprite = bossSprite;
            this.colors = {
                1: '#ff00ff',
                2: '#ff0088',
                3: '#ff0000'
            };
            this.name = '균형형 보스';
        } else if (type === 2) {
            this.speed = 2;
            this.health = 40 + level * 15;
            this.shootCooldown = 25;
            this.sprite = bossSprite2;
            this.colors = {
                1: '#00ffff',
                2: '#0088ff',
                3: '#ffff00'
            };
            this.name = '속도형 보스';
        } else {
            this.speed = 0.6;
            this.health = 70 + level * 25;
            this.shootCooldown = 50;
            this.sprite = bossSprite3;
            this.colors = {
                1: '#00ff00',
                2: '#88ff00',
                3: '#ff8800'
            };
            this.name = '방어형 보스';
        }
        
        this.maxHealth = this.health;
        this.bullets = [];
        this.currentShootCooldown = this.shootCooldown;
        this.moveDirection = 1;
        this.phase = 1;
        this.phaseTimer = 0;
        this.entering = true;
        this.movePattern = 0;
        this.moveTimer = 0;
        this.originalY = 30;
        this.angle = 0;
    }

    draw() {
        const pixelSize = Math.floor(this.width / 18);

        ctx.shadowBlur = 20;
        ctx.shadowColor = this.colors[1];

        for (let row = 0; row < this.sprite.length; row++) {
            for (let col = 0; col < this.sprite[row].length; col++) {
                const pixel = this.sprite[row][col];
                if (pixel !== 0) {
                    ctx.fillStyle = this.colors[pixel];
                    ctx.fillRect(
                        this.x + col * pixelSize,
                        this.y + row * pixelSize,
                        pixelSize,
                        pixelSize
                    );
                }
            }
        }

        ctx.shadowBlur = 0;

        const barWidth = canvas.width - 40;
        const barHeight = 20;
        const barX = 20;
        const barY = 50;

        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(barX - 2, barY - 2, barWidth + 4, barHeight + 4);

        ctx.fillStyle = '#ff0000';
        ctx.fillRect(barX, barY, barWidth, barHeight);
        ctx.fillStyle = '#00ff00';
        ctx.fillRect(barX, barY, barWidth * (this.health / this.maxHealth), barHeight);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 14px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(`${this.name}: ${Math.ceil(this.health)}/${this.maxHealth}`, canvas.width / 2, barY + 15);
        ctx.textAlign = 'left';
    }

    update() {
        if (this.entering) {
            this.y += this.speed;
            if (this.y >= 30) {
                this.entering = false;
                this.originalY = this.y;
            }
            return;
        }

        this.moveTimer++;
        if (this.moveTimer > 600) {
            this.movePattern = (this.movePattern + 1) % 3;
            this.moveTimer = 0;
            this.angle = 0;
        }

        if (this.movePattern === 0) {
            this.x += this.speed * 2 * this.moveDirection;
            if (this.x <= 0 || this.x >= canvas.width - this.width) {
                this.moveDirection *= -1;
            }
        } else if (this.movePattern === 1) {
            this.angle += 0.02;
            this.x = canvas.width / 2 - this.width / 2 + Math.cos(this.angle) * 150;
            this.y = this.originalY + Math.sin(this.angle) * 30;
        } else {
            this.y = this.originalY + Math.sin(this.moveTimer * 0.05) * 40;
        }

        this.phaseTimer++;
        if (this.phaseTimer > 250) {
            this.phase = (this.phase % 6) + 1;
            this.phaseTimer = 0;
        }

        this.currentShootCooldown--;
        if (this.currentShootCooldown <= 0) {
            this.attack();
            this.currentShootCooldown = this.shootCooldown;
        }

        this.bullets = this.bullets.filter(bullet => {
            bullet.update();
            bullet.draw();

            if (checkCollision(bullet, player)) {
                player.hit();
                return false;
            }

            return bullet.y < canvas.height;
        });
    }

    attack() {
        const centerX = this.x + this.width / 2;
        const bottomY = this.y + this.height;
        const mainColor = this.colors[1];
        const subColor = this.colors[2];

        if (this.type === 2) {
            this.attackSpeed(centerX, bottomY, mainColor, subColor);
        } else if (this.type === 3) {
            this.attackDefense(centerX, bottomY, mainColor, subColor);
        } else {
            this.attackBalanced(centerX, bottomY, mainColor, subColor);
        }

        playSound('shoot');
    }

    attackSpeed(centerX, bottomY, mainColor, subColor) {
        if (this.phase === 1) {
            for (let i = -2; i <= 2; i++) {
                this.bullets.push(new Bullet(centerX - 5 + i * 10, bottomY, 7, mainColor, 'basic', i * 0.25));
            }
        } else if (this.phase === 2) {
            for (let i = -3; i <= 3; i++) {
                this.bullets.push(new Bullet(centerX - 5 + i * 12, bottomY, 6, subColor, 'basic', i * 0.2));
            }
        } else if (this.phase === 3) {
            for (let offset of [-15, 15]) {
                const angle = Math.atan2(player.y - bottomY, player.x + player.width / 2 - (centerX + offset));
                const bullet = new Bullet(centerX - 5 + offset, bottomY, 5, mainColor);
                bullet.speedX = Math.cos(angle) * 5;
                bullet.speedY = Math.sin(angle) * 5;
                this.bullets.push(bullet);
            }
        } else if (this.phase === 4) {
            for (let i = 0; i < 12; i++) {
                const angle = (Math.PI * 2 / 12) * i;
                const bullet = new Bullet(centerX - 5, bottomY, 4, subColor);
                bullet.speedX = Math.cos(angle) * 4;
                bullet.speedY = Math.sin(angle) * 4;
                this.bullets.push(bullet);
            }
        } else if (this.phase === 5) {
            for (let i = -4; i <= 4; i++) {
                this.bullets.push(new Bullet(centerX - 5 + i * 8, bottomY, 6 + Math.abs(i) * 0.5, mainColor, 'basic', i * 0.2));
            }
        } else {
            for (let i = 0; i < 5; i++) {
                const bullet = new Bullet(centerX - 40 + i * 20, bottomY, 9, subColor);
                bullet.height = 25;
                this.bullets.push(bullet);
            }
        }
    }

    attackDefense(centerX, bottomY, mainColor, subColor) {
        if (this.phase === 1) {
            for (let i = -1; i <= 1; i++) {
                const bullet = new Bullet(centerX - 8 + i * 30, bottomY, 4, mainColor);
                bullet.width = 16;
                bullet.height = 16;
                if (i !== 0) bullet.speedX = i * 0.5;
                this.bullets.push(bullet);
            }
        } else if (this.phase === 2) {
            for (let i = -2; i <= 2; i++) {
                const bullet = new Bullet(centerX - 8 + i * 20, bottomY, 4, subColor, 'basic', i * 0.15);
                bullet.width = 14;
                bullet.height = 14;
                this.bullets.push(bullet);
            }
        } else if (this.phase === 3) {
            const angle = Math.atan2(player.y - bottomY, player.x + player.width / 2 - centerX);
            const bullet = new Bullet(centerX - 10, bottomY, 3, mainColor);
            bullet.width = 20;
            bullet.height = 20;
            bullet.speedX = Math.cos(angle) * 3;
            bullet.speedY = Math.sin(angle) * 3;
            this.bullets.push(bullet);
        } else if (this.phase === 4) {
            for (let i = 0; i < 6; i++) {
                const angle = (Math.PI * 2 / 6) * i;
                const bullet = new Bullet(centerX - 8, bottomY, 2.5, subColor);
                bullet.width = 16;
                bullet.height = 16;
                bullet.speedX = Math.cos(angle) * 2.5;
                bullet.speedY = Math.sin(angle) * 2.5;
                this.bullets.push(bullet);
            }
        } else if (this.phase === 5) {
            for (let i = -2; i <= 2; i++) {
                const bullet = new Bullet(centerX - 8 + i * 25, bottomY, 4 + Math.abs(i), mainColor, 'basic', i * 0.1);
                bullet.width = 14;
                bullet.height = 14;
                this.bullets.push(bullet);
            }
        } else {
            for (let i = 0; i < 3; i++) {
                const bullet = new Bullet(centerX - 45 + i * 45, bottomY, 6, subColor);
                bullet.width = 15;
                bullet.height = 40;
                this.bullets.push(bullet);
            }
        }
    }

    attackBalanced(centerX, bottomY, mainColor, subColor) {
        if (this.phase === 1) {
            this.bullets.push(new Bullet(centerX - 5, bottomY, 6, mainColor));
            this.bullets.push(new Bullet(centerX - 20, bottomY, 5, mainColor, 'basic', -0.3));
            this.bullets.push(new Bullet(centerX + 10, bottomY, 5, mainColor, 'basic', 0.3));
        } else if (this.phase === 2) {
            for (let i = -2; i <= 2; i++) {
                this.bullets.push(new Bullet(centerX - 5 + i * 15, bottomY, 5, subColor, 'basic', i * 0.2));
            }
        } else if (this.phase === 3) {
            const angle = Math.atan2(player.y - bottomY, player.x + player.width / 2 - centerX);
            const bullet = new Bullet(centerX - 5, bottomY, 4, mainColor);
            bullet.speedX = Math.cos(angle) * 4;
            bullet.speedY = Math.sin(angle) * 4;
            this.bullets.push(bullet);
        } else if (this.phase === 4) {
            for (let i = 0; i < 8; i++) {
                const angle = (Math.PI * 2 / 8) * i;
                const bullet = new Bullet(centerX - 5, bottomY, 3, subColor);
                bullet.speedX = Math.cos(angle) * 3;
                bullet.speedY = Math.sin(angle) * 3;
                this.bullets.push(bullet);
            }
        } else if (this.phase === 5) {
            for (let i = -3; i <= 3; i++) {
                const bullet = new Bullet(centerX - 5 + i * 10, bottomY, 5 + Math.abs(i), mainColor, 'basic', i * 0.15);
                this.bullets.push(bullet);
            }
        } else {
            for (let i = 0; i < 3; i++) {
                const bullet = new Bullet(centerX - 30 + i * 30, bottomY, 8, subColor);
                bullet.height = 30;
                this.bullets.push(bullet);
            }
        }
    }

    hit(damage = 1) {
        this.health -= damage;
        if (this.health <= 0) {
            const baseScore = 5000;
            const difficulty = difficultySettings[gameState.difficulty];
            
            gameState.lastBossLevel = gameState.level;
            
            gameState.score += Math.floor(baseScore * difficulty.scoreMultiplier);
            gameState.coins += 500;
            gameState.bossDefeated++;
            gameState.bossActive = false;
            updateScore();
            updateCoins();
            createExplosion(this.x + this.width / 2, this.y + this.height / 2, '#ff00ff');
            playSound('explosion');
            return true;
        }
        return false;
    }
}

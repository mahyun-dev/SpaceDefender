// 유틸리티 함수들

// 충돌 감지
function checkCollision(obj1, obj2) {
    if (!obj1 || !obj2) return false;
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

// AudioContext 재사용을 위한 전역 변수
let audioContext = null;

// 사운드 효과
function playSound(type) {
    if (!gameState.soundEnabled) return;
    
    try {
        if (!audioContext) {
            audioContext = new (window.AudioContext || window.webkitAudioContext)();
        }
        
        if (audioContext.state === 'suspended') {
            audioContext.resume();
        }
        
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
    } catch (error) {
        console.warn('오디오 재생 실패:', error);
    }
}

// 레벨 계산 함수
function calculateLevel(score) {
    let level = 1;
    let requiredScore = 0;
    
    while (score >= requiredScore) {
        requiredScore += 1000 + (level - 1) * 500;
        if (score >= requiredScore) {
            level++;
        }
    }
    
    return level;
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

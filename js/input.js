// 입력 처리 (키보드 및 터치)

// 키보드 이벤트 설정
function setupKeyboardControls() {
    document.addEventListener('keydown', (e) => {
        keys[e.key] = true;
        if (e.key === ' ' && gameState.running && !gameState.paused) {
            e.preventDefault();
            player.shoot();
        }
        if (e.key === 'p' || e.key === 'P') {
            if (gameState.running) {
                togglePause();
            }
        }
        if (e.key === 'm' || e.key === 'M') {
            toggleSound();
        }
    });
    
    document.addEventListener('keyup', (e) => {
        keys[e.key] = false;
    });

    document.addEventListener('keydown', (e) => {
        if ((e.key === 'u' || e.key === 'U') && gameState.running && !document.getElementById('shopScreen').classList.contains('hidden') === false) {
            toggleShop();
        }
    }, { once: false });
}

// 터치 컨트롤 설정
function setupTouchControls() {
    const joystick = document.getElementById('joystick');
    const joystickInner = document.getElementById('joystickInner');
    const shootButton = document.getElementById('shootButton');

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

    shootButton.addEventListener('touchstart', (e) => {
        e.preventDefault();
        touchControls.shoot = true;
    });

    shootButton.addEventListener('touchend', (e) => {
        e.preventDefault();
        touchControls.shoot = false;
    });
}

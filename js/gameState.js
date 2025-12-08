// 게임 상태 관리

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
    coins: parseInt(localStorage.getItem('coins')) || 500000,
    weaponType: localStorage.getItem('weaponType') || 'basic',
    upgrades: {
        speed: parseInt(localStorage.getItem('upgrade_speed')) || 0,
        firerate: parseInt(localStorage.getItem('upgrade_firerate')) || 0,
        damage: parseInt(localStorage.getItem('upgrade_damage')) || 0
    },
    ownedWeapons: JSON.parse(localStorage.getItem('ownedWeapons') || '["basic"]'),
    bossActive: false,
    bossDefeated: 0,
    lastBossLevel: 0
};

// 모바일 터치 컨트롤
let touchControls = {
    joystick: { active: false, x: 0, y: 0, startX: 0, startY: 0 },
    shoot: false
};

// 키보드 입력
const keys = {};

// 난이도 설정
function setDifficulty(level) {
    gameState.difficulty = level;
    localStorage.setItem('difficulty', level);
    
    document.querySelectorAll('.difficulty-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    document.getElementById(level + 'Btn').classList.add('active');
}

// Get HTML elements
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const scoreText = document.getElementById("score");
const bestText = document.getElementById("best");

const startScreen = document.getElementById("startScreen");
const gameOverScreen = document.getElementById("gameOverScreen");
const winScreen = document.getElementById("winScreen");

const startBtn = document.getElementById("startBtn");
const restartBtn = document.getElementById("restartBtn");
const winRestartBtn = document.getElementById("winRestartBtn");

// Game settings
const WIDTH = canvas.width;
const HEIGHT = canvas.height;

const GRAVITY = 0.32;
const JUMP = -6.2;
const PIPE_SPEED = 2.5;
const PIPE_WIDTH = 65;
const PIPE_GAP = 160;
const WIN_SCORE = 20;

// Bird object
let bird = {
    x: 85,
    y: 250,
    radius: 16,
    velocity: 0
};

// Game variables
let pipes = [];
let particles = [];
let stars = [];

let score = 0;
let bestScore = 0;
let gameRunning = false;
let gameFinished = false;
let animationFrame;

// Load best score safely
try {
    bestScore = Number(localStorage.getItem("birdBest")) || 0;
} catch (error) {
    bestScore = 0;
}

bestText.textContent = bestScore;

// Create background stars
for (let i = 0; i < 45; i++) {
    stars.push({
        x: Math.random() * WIDTH,
        y: Math.random() * HEIGHT,
        size: Math.random() * 2 + 1,
        speed: Math.random() * 0.5 + 0.2
    });
}

// Sound effect
function playSound(frequency) {
    try {
        const audio = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audio.createOscillator();
        const gain = audio.createGain();

        oscillator.type = "sine";
        oscillator.frequency.value = frequency;

        gain.gain.setValueAtTime(0.08, audio.currentTime);
        gain.gain.exponentialRampToValueAtTime(
            0.001,
            audio.currentTime + 0.15
        );

        oscillator.connect(gain);
        gain.connect(audio.destination);

        oscillator.start();
        oscillator.stop(audio.currentTime + 0.15);
    } catch (error) {
        // Game still works if sound is unavailable
    }
}

// Draw background
function drawBackground() {
    const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);

    gradient.addColorStop(0, "#160044");
    gradient.addColorStop(0.5, "#390078");
    gradient.addColorStop(1, "#080d35");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Draw stars
    stars.forEach(star => {
        ctx.fillStyle = "#ffffff";
        ctx.globalAlpha = 0.4 + Math.random() * 0.6;

        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fill();

        star.x -= star.speed;

        if (star.x < 0) {
            star.x = WIDTH;
        }
    });

    ctx.globalAlpha = 1;

    // Decorative glowing circles
    ctx.fillStyle = "rgba(255, 0, 230, 0.10)";
    ctx.beginPath();
    ctx.arc(320, 100, 75, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(0, 245, 255, 0.08)";
    ctx.beginPath();
    ctx.arc(50, 400, 65, 0, Math.PI * 2);
    ctx.fill();
}

// Draw bird
function drawBird() {
    ctx.save();

    ctx.translate(bird.x, bird.y);

    let angle = Math.min(
        Math.PI / 4,
        Math.max(-Math.PI / 4, bird.velocity * 0.06)
    );

    ctx.rotate(angle);

    // Bird glow
    ctx.shadowBlur = 20;
    ctx.shadowColor = "#ffe600";

    // Body
    const bodyGradient = ctx.createLinearGradient(-15, -15, 15, 15);
    bodyGradient.addColorStop(0, "#fff700");
    bodyGradient.addColorStop(1, "#ff8c00");

    ctx.fillStyle = bodyGradient;
    ctx.beginPath();
    ctx.ellipse(0, 0, 18, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wing
    ctx.fillStyle = "#ff5e00";
    ctx.beginPath();
    ctx.ellipse(-7, 5, 9, 5, -0.3, 0, Math.PI * 2);
    ctx.fill();

    // Eye
    ctx.shadowBlur = 0;
    ctx.fillStyle = "white";
    ctx.beginPath();
    ctx.arc(9, -5, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#160044";
    ctx.beginPath();
    ctx.arc(11, -5, 2, 0, Math.PI * 2);
    ctx.fill();

    // Beak
    ctx.fillStyle = "#ff3d00";
    ctx.beginPath();
    ctx.moveTo(15, 0);
    ctx.lineTo(26, 4);
    ctx.lineTo(15, 7);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
}

// Create obstacles
function createPipe() {
    const topHeight = Math.random() * 180 + 70;

    pipes.push({
        x: WIDTH,
        top: topHeight,
        bottom: topHeight + PIPE_GAP,
        passed: false
    });
}

// Draw obstacles
function drawPipes() {
    pipes.forEach(pipe => {
        ctx.save();

        ctx.shadowColor = "#00ff9d";
        ctx.shadowBlur = 15;

        const pipeGradient = ctx.createLinearGradient(
            pipe.x, 0, pipe.x + PIPE_WIDTH, 0
        );

        pipeGradient.addColorStop(0, "#007f5f");
        pipeGradient.addColorStop(0.5, "#00ff9d");
        pipeGradient.addColorStop(1, "#008f68");

        ctx.fillStyle = pipeGradient;

        // Top pipe
        ctx.fillRect(pipe.x, 0, PIPE_WIDTH, pipe.top - 18);
        ctx.fillRect(pipe.x - 6, pipe.top - 18, PIPE_WIDTH + 12, 18);

        // Bottom pipe
        ctx.fillRect(
            pipe.x,
            pipe.bottom + 18,
            PIPE_WIDTH,
            HEIGHT - pipe.bottom
        );

        ctx.fillRect(
            pipe.x - 6,
            pipe.bottom,
            PIPE_WIDTH + 12,
            18
        );

        // Pipe outlines
        ctx.strokeStyle = "#baffea";
        ctx.lineWidth = 2;

        ctx.strokeRect(pipe.x, 0, PIPE_WIDTH, pipe.top - 18);
        ctx.strokeRect(
            pipe.x,
            pipe.bottom + 18,
            PIPE_WIDTH,
            HEIGHT - pipe.bottom
        );

        ctx.restore();
    });
}

// Update obstacles
function updatePipes() {
    pipes.forEach(pipe => {
        pipe.x -= PIPE_SPEED;

        // Increase score
        if (!pipe.passed && pipe.x + PIPE_WIDTH < bird.x) {
            pipe.passed = true;
            score++;

            scoreText.textContent = score;

            playSound(700);
            createParticles(bird.x, bird.y);

            if (score > bestScore) {
                bestScore = score;
                bestText.textContent = bestScore;

                try {
                    localStorage.setItem("birdBest", bestScore);
                } catch (error) {
                    // Best score remains available during this session
                }
            }

            // Winning condition
            if (score >= WIN_SCORE) {
                winGame();
            }
        }
    });

    // Remove old obstacles
    pipes = pipes.filter(pipe => pipe.x + PIPE_WIDTH > 0);
}

// Bird movement
function updateBird() {
    bird.velocity += GRAVITY;
    bird.y += bird.velocity;
}

// Bird jumping
function fly() {
    if (!gameRunning || gameFinished) return;

    bird.velocity = JUMP;
    playSound(450);

    createParticles(bird.x - 10, bird.y);
}

// Create sparkle particles
function createParticles(x, y) {
    for (let i = 0; i < 7; i++) {
        particles.push({
            x: x,
            y: y,
            vx: (Math.random() - 0.5) * 4,
            vy: (Math.random() - 0.5) * 4,
            life: 25,
            size: Math.random() * 4 + 2
        });
    }
}

// Draw particles
function drawParticles() {
    particles.forEach(p => {
        ctx.globalAlpha = p.life / 25;
        ctx.fillStyle = "#ffe600";
        ctx.shadowColor = "#ff00e6";
        ctx.shadowBlur = 12;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();

        p.x += p.vx;
        p.y += p.vy;
        p.life--;
    });

    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;

    particles = particles.filter(p => p.life > 0);
}

// Collision detection
function checkCollision() {

    // Check top and bottom boundaries
    if (
        bird.y + bird.radius > HEIGHT ||
        bird.y - bird.radius < 0
    ) {
        endGame();
        return;
    }

    // Check pipe collision
    pipes.forEach(pipe => {
        const birdLeft = bird.x - bird.radius;
        const birdRight = bird.x + bird.radius;
        const birdTop = bird.y - bird.radius;
        const birdBottom = bird.y + bird.radius;

        const horizontalCollision =
            birdRight > pipe.x &&
            birdLeft < pipe.x + PIPE_WIDTH;

        const verticalCollision =
            birdTop < pipe.top ||
            birdBottom > pipe.bottom;

        if (horizontalCollision && verticalCollision) {
            endGame();
        }
    });
}

// End game
function endGame() {
    if (!gameRunning) return;

    gameRunning = false;
    gameFinished = true;

    playSound(180);

    document.getElementById("finalScore").textContent = score;

    document.getElementById("resultMessage").textContent =
        score >= 10 ? "Amazing flying! 🌟" : "Keep practicing! 💜";

    gameOverScreen.classList.remove("hidden");
}

// Win game
function winGame() {
    if (!gameRunning) return;

    gameRunning = false;
    gameFinished = true;

    playSound(1000);

    document.getElementById("winScore").textContent = score;

    winScreen.classList.remove("hidden");

    // Celebration sparkles
    for (let i = 0; i < 60; i++) {
        createParticles(
            Math.random() * WIDTH,
            Math.random() * HEIGHT
        );
    }
}

// Reset game
function resetGame() {
    bird = {
        x: 85,
        y: 250,
        radius: 16,
        velocity: 0
    };

    pipes = [];
    particles = [];

    score = 0;
    scoreText.textContent = score;

    gameRunning = true;
    gameFinished = false;

    startScreen.classList.add("hidden");
    gameOverScreen.classList.add("hidden");
    winScreen.classList.add("hidden");

    createPipe();
}

// Start button
startBtn.addEventListener("click", resetGame);

// Restart buttons
restartBtn.addEventListener("click", resetGame);
winRestartBtn.addEventListener("click", resetGame);

// Mouse and touch controls
canvas.addEventListener("pointerdown", fly);

// Keyboard controls
document.addEventListener("keydown", function(event) {
    if (
        event.code === "Space" ||
        event.code === "ArrowUp"
    ) {
        event.preventDefault();

        if (gameRunning) {
            fly();
        }
    }
});

// Main game loop
function gameLoop() {

    drawBackground();

    if (gameRunning) {
        updateBird();
        updatePipes();

        // Create new pipes
        if (
            pipes.length === 0 ||
            pipes[pipes.length - 1].x < WIDTH - 190
        ) {
            createPipe();
        }

        checkCollision();
    }

    drawPipes();
    drawBird();
    drawParticles();

    animationFrame = requestAnimationFrame(gameLoop);
}

// Start animation
gameLoop();
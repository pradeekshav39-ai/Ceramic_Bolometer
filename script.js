
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlayTitle");
const overlayText = document.getElementById("overlayText");
const mainButton = document.getElementById("mainButton");

const levelDisplay = document.getElementById("levelDisplay");
const scoreDisplay = document.getElementById("scoreDisplay");
const timeDisplay = document.getElementById("timeDisplay");
const livesDisplay = document.getElementById("livesDisplay");
const missionText = document.getElementById("missionText");
const progressBar = document.getElementById("progressBar");

const levels = [
  { name: "Basic Calibration", target: 60, speed: 2.1, spawn: 85, time: 60 },
  { name: "Thermal Detection", target: 100, speed: 2.8, spawn: 65, time: 65 },
  { name: "Advanced Sensor Lab", target: 140, speed: 3.5, spawn: 48, time: 70 }
];

const GAME_CONFIG = {
  width: 900,
  height: 520,
  startingLives: 3,
  playerStartX: 450,
  playerStartY: 455
};

let level = 0;
let score = 0;
let lives = 3;
let timeLeft = 60;
let scoreMultiplier = 1;

let player = {
  x: 450,
  y: 455,
  width: 100,
  height: 28,
  speed: 7.5
};

let particles = [];
let stars = [];
let frame = 0;
let running = false;
let paused = false;
let gameStarted = false;
let soundOn = true;

let lastTime = 0;
let spawnCounter = 0;
let timerAccumulator = 0;
let animationId = null;
let audioContext = null;

const keys = { left: false, right: false };

function currentLevel() {
  return levels[level];
}

function getLevelName() {
  return levels[level]?.name || "Mission Complete";
}

function formatTime(seconds) {
  return String(Math.max(0, seconds)).padStart(2, "0");
}

function createStars() {
  stars = [];

  for (let i = 0; i < 65; i++) {
    stars.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      size: Math.random() * 2 + 0.5
    });
  }
}

function updateHUD() {
  levelDisplay.textContent = level + 1;
  scoreDisplay.textContent = score;
  timeDisplay.textContent = formatTime(timeLeft);
  livesDisplay.textContent = lives;

  if (level < levels.length) {
    missionText.textContent =
      `${getLevelName()}: Collect ${currentLevel().target} energy points.`;

    progressBar.style.width =
      Math.min(100, (score / currentLevel().target) * 100) + "%";
  }
}

function showOverlay(title, message, buttonText) {
  overlayTitle.textContent = title;
  overlayText.textContent = message;
  mainButton.textContent = buttonText;
  overlay.classList.remove("hidden");
}

function hideOverlay() {
  overlay.classList.add("hidden");
}

function playTone(frequency, duration = 0.09) {
  if (!soundOn) return;

  try {
    const AudioContextClass =
      window.AudioContext || window.webkitAudioContext;

    if (!AudioContextClass) return;

    if (!audioContext) audioContext = new AudioContextClass();

    if (audioContext.state === "suspended") audioContext.resume();

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.frequency.value = frequency;
    oscillator.type = "sine";

    gain.gain.setValueAtTime(0.08, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      audioContext.currentTime + duration
    );

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);
  } catch (error) {
    console.log("Audio unavailable");
  }
}

function toggleSound() {
  soundOn = !soundOn;

  document.getElementById("soundButton").textContent =
    soundOn ? "♫ SOUND ON" : "♫ SOUND OFF";

  if (soundOn) playTone(600);
}

function resetLives() {
  lives = GAME_CONFIG.startingLives;
  updateHUD();
}

function spawnParticle() {
  const isCold = Math.random() < 0.28;

  particles.push({
    x: 25 + Math.random() * 850,
    y: -15,
    radius: isCold ? 9 : 11,
    speed: currentLevel().speed + Math.random() * 1.2,
    type: isCold ? "cold" : "heat",
    rotation: Math.random() * Math.PI * 2,
    pulse: Math.random() * 5
  });
}

function drawBackground() {
  const gradient = ctx.createLinearGradient(0, 0, 0, 520);

  gradient.addColorStop(0, "#0d2639");
  gradient.addColorStop(1, "#081421");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 900, 520);

  ctx.strokeStyle = "rgba(87,155,190,0.12)";
  ctx.lineWidth = 1;

  for (let x = 0; x <= 900; x += 45) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 520);
    ctx.stroke();
  }

  for (let y = 0; y <= 520; y += 45) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(900, y);
    ctx.stroke();
  }

  stars.forEach(star => {
    ctx.fillStyle = "rgba(160,210,240,0.5)";
    ctx.fillRect(star.x, star.y, star.size, star.size);
  });

  ctx.beginPath();
  ctx.arc(450, 35, 28 + Math.sin(frame * 0.05) * 3, 0, Math.PI * 2);
  ctx.fillStyle = "#ff914d";
  ctx.shadowColor = "#ff793d";
  ctx.shadowBlur = 30;
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.fillStyle = "#fff0c5";
  ctx.font = "bold 11px Arial";
  ctx.textAlign = "center";
  ctx.fillText("THERMAL SOURCE", 450, 82);
}

function drawPlayer() {
  ctx.save();

  ctx.shadowColor = "#ffad56";
  ctx.shadowBlur = 22;

  const gradient = ctx.createLinearGradient(
    player.x - 50, player.y,
    player.x + 50, player.y + 30
  );

  gradient.addColorStop(0, "#ffdc92");
  gradient.addColorStop(0.5, "#e78c50");
  gradient.addColorStop(1, "#a74f3c");

  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.roundRect(player.x - 50, player.y, 100, 28, 12);
  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.strokeStyle = "#fff0bd";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#542d29";
  ctx.beginPath();
  ctx.arc(player.x, player.y + 14, 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 10px Arial";
  ctx.textAlign = "center";
  ctx.fillText("SENSOR", player.x, player.y + 45);

  ctx.restore();
}

function drawParticles() {
  particles.forEach(p => {
    ctx.save();

    p.rotation += 0.01;

    const isHeat = p.type === "heat";

    ctx.translate(p.x, p.y);
    ctx.rotate(p.rotation);

    ctx.shadowColor = isHeat ? "#ff7b35" : "#48c9ff";
    ctx.shadowBlur = 20;

    ctx.beginPath();
    ctx.arc(0, 0, p.radius + Math.sin(frame * 0.1 + p.pulse), 0, Math.PI * 2);

    ctx.fillStyle = isHeat ? "#ff994c" : "#52caff";
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 10px Arial";
    ctx.textAlign = "center";
    ctx.fillText(isHeat ? "+" : "−", 0, 3);

    ctx.restore();
  });
}

function drawScene() {
  drawBackground();
  drawParticles();
  drawPlayer();
}

function update(delta) {
  if (!running || paused) return;

  const step = Math.min(delta / 16.67, 2);

  if (keys.left) player.x -= player.speed * step;
  if (keys.right) player.x += player.speed * step;

  player.x = Math.max(55, Math.min(845, player.x));

  spawnCounter += delta;

  if (spawnCounter >= currentLevel().spawn) {
    spawnParticle();
    spawnCounter = 0;
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];

    p.y += p.speed * step;

    const touching =
      p.y + p.radius >= player.y &&
      p.y - p.radius <= player.y + player.height &&
      Math.abs(p.x - player.x) < 55;

    if (touching) {
      if (p.type === "heat") {
        score += 10 * scoreMultiplier;
        playTone(620);
      } else {
        lives--;
        playTone(180);
      }

      particles.splice(i, 1);
      updateHUD();

      if (score >= currentLevel().target) {
        completeLevel();
        return;
      }

      if (lives <= 0) {
        endGame();
        return;
      }

      continue;
    }

    if (p.y > 540) particles.splice(i, 1);
  }

  timerAccumulator += delta;

  if (timerAccumulator >= 1000) {
    const elapsedSeconds = Math.floor(timerAccumulator / 1000);
    timeLeft -= elapsedSeconds;
    timerAccumulator %= 1000;

    updateHUD();

    if (timeLeft <= 0) endGame();
  }
}

function stopMovement() {
  keys.left = false;
  keys.right = false;
}

function loadLevel() {
  const data = currentLevel();

  particles = [];
  player.x = GAME_CONFIG.playerStartX;
  player.y = GAME_CONFIG.playerStartY;

  timeLeft = data.time;
  spawnCounter = 0;
  timerAccumulator = 0;

  paused = false;
  running = true;

  stopMovement();
  updateHUD();
  hideOverlay();

  lastTime = performance.now();
}

function startMission() {
  if (paused && running) {
    paused = false;
    hideOverlay();
    stopMovement();
    lastTime = performance.now();
    return;
  }

  if (!gameStarted) {
    gameStarted = true;
    level = 0;
    score = 0;
    lives = GAME_CONFIG.startingLives;
    scoreMultiplier = 1;
  } else if (!running && level >= levels.length) {
    level = 0;
    score = 0;
    lives = GAME_CONFIG.startingLives;
    scoreMultiplier = 1;
  }

  if (!running) {
    loadLevel();
    mainButton.onclick = startMission;
  }
}

function pauseGame() {
  if (!running || paused) return;

  paused = true;
  stopMovement();

  showOverlay(
    "MISSION PAUSED",
    "Your thermal detection mission is on hold.",
    "RESUME"
  );
}

function completeLevel() {
  running = false;
  stopMovement();
  playTone(850, 0.25);

  if (level < levels.length - 1) {
    showOverlay(
      "LEVEL COMPLETE!",
      `${currentLevel().name} completed! Your score is ${score}.`,
      "NEXT LEVEL"
    );

    mainButton.onclick = () => {
      level++;
      loadLevel();
      mainButton.onclick = startMission;
    };
  } else {
    const best = Math.max(
      score,
      Number(localStorage.getItem("ceramicBolometerBest") || 0)
    );

    localStorage.setItem("ceramicBolometerBest", best);

    level = levels.length;

    showOverlay(
      "MISSION ACCOMPLISHED!",
      `You completed all three levels! Final score: ${score}. Best score: ${best}.`,
      "PLAY AGAIN"
    );

    mainButton.onclick = () => {
      gameStarted = false;
      mainButton.onclick = startMission;
      startMission();
    };
  }
}

function endGame() {
  running = false;
  stopMovement();

  showOverlay(
    "MISSION FAILED",
    "Your mission ended. Try again and collect more thermal energy.",
    "RESTART"
  );

  mainButton.onclick = () => {
    gameStarted = false;
    level = 0;
    score = 0;
    lives = GAME_CONFIG.startingLives;
    mainButton.onclick = startMission;
    startMission();
  };
}

function gameLoop(timestamp) {
  if (!lastTime) lastTime = timestamp;

  const delta = Math.min(timestamp - lastTime, 100);
  lastTime = timestamp;

  frame++;

  update(delta);
  drawScene();

  animationId = requestAnimationFrame(gameLoop);
}

function movePlayerFromPointer(event) {
  const rect = canvas.getBoundingClientRect();

  player.x =
    (event.clientX - rect.left) * (canvas.width / rect.width);

  player.x = Math.max(55, Math.min(845, player.x));
}

canvas.addEventListener("pointerdown", event => {
  if (running && !paused) {
    canvas.setPointerCapture(event.pointerId);
    movePlayerFromPointer(event);
  }
});

canvas.addEventListener("pointermove", event => {
  if (
    running &&
    !paused &&
    (event.pointerType !== "mouse" || event.buttons === 1)
  ) {
    movePlayerFromPointer(event);
  }
});

canvas.addEventListener("contextmenu", event => {
  event.preventDefault();
});

canvas.addEventListener("pointercancel", stopMovement);

document.addEventListener("keydown", event => {
  if (["ArrowLeft", "ArrowRight", " "].includes(event.key)) {
    event.preventDefault();
  }

  if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") {
    keys.left = true;
  }

  if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") {
    keys.right = true;
  }

  if (event.key === "Escape") pauseGame();
});

document.addEventListener("keyup", event => {
  if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") {
    keys.left = false;
  }

  if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") {
    keys.right = false;
  }
});

function holdButton(buttonId, direction) {
  const button = document.getElementById(buttonId);

  button.addEventListener("pointerdown", event => {
    event.preventDefault();

    if (running && !paused) {
      keys[direction] = true;
      button.setPointerCapture(event.pointerId);
    }
  });

  ["pointerup", "pointerleave", "pointercancel", "lostpointercapture"].forEach(type => {
    button.addEventListener(type, () => {
      keys[direction] = false;
    });
  });
}

holdButton("leftButton", "left");
holdButton("rightButton", "right");

mainButton.addEventListener("click", startMission);

document.getElementById("pauseButton").addEventListener(
  "click",
  pauseGame
);

document.getElementById("soundButton").addEventListener(
  "click",
  toggleSound
);

createStars();
drawScene();
updateHUD();

animationId = requestAnimationFrame(gameLoop);

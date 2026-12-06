
"use strict";

/* =========================================
   CERAMIC BOLOMETER - COMPLETE GAME SCRIPT
   Laptop + Mobile Support
========================================= */

const canvas = document.getElementById("gameCanvas");
const ctx = canvas ? canvas.getContext("2d") : null;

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

const leftButton = document.getElementById("leftButton");
const rightButton = document.getElementById("rightButton");
const pauseButton = document.getElementById("pauseButton");
const soundButton = document.getElementById("soundButton");

/* Check that the HTML elements exist */
const requiredElements = [
  canvas, ctx, overlay, overlayTitle, overlayText, mainButton,
  levelDisplay, scoreDisplay, timeDisplay, livesDisplay,
  missionText, progressBar, leftButton, rightButton,
  pauseButton, soundButton
];

if (requiredElements.some(element => !element)) {
  console.error("Ceramic Bolometer: One or more HTML elements are missing. Check index.html IDs.");
} else {
  initializeGame();
}

function initializeGame() {

  /* LEVEL SETTINGS */
  const levels = [
    {
      name: "Basic Calibration",
      target: 60,
      speed: 2.1,
      spawn: 850,
      time: 60
    },
    {
      name: "Thermal Detection",
      target: 100,
      speed: 2.8,
      spawn: 700,
      time: 65
    },
    {
      name: "Advanced Sensor Lab",
      target: 140,
      speed: 3.5,
      spawn: 580,
      time: 70
    }
  ];

  /* GAME VARIABLES */
  let level = 0;
  let score = 0;
  let lives = 3;
  let timeLeft = 60;

  let running = false;
  let paused = false;
  let soundOn = true;

  let particles = [];
  let stars = [];

  let lastTime = 0;
  let spawnCounter = 0;
  let timerCounter = 0;
  let frame = 0;

  let audioContext = null;
  let buttonMode = "start";

  const keys = {
    left: false,
    right: false
  };

  const player = {
    x: 450,
    y: 455,
    width: 100,
    height: 28,
    speed: 7.5
  };

  /* SAFE ROUNDED RECTANGLE */
  function roundedRect(x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);

    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + width - r, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + r);
    ctx.lineTo(x + width, y + height - r);
    ctx.quadraticCurveTo(
      x + width, y + height,
      x + width - r, y + height
    );
    ctx.lineTo(x + r, y + height);
    ctx.quadraticCurveTo(
      x, y + height,
      x, y + height - r
    );
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  /* CREATE BACKGROUND STARS */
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

  /* UPDATE HUD */
  function updateHUD() {
    levelDisplay.textContent = Math.min(level + 1, levels.length);
    scoreDisplay.textContent = score;
    timeDisplay.textContent = Math.max(0, timeLeft);
    livesDisplay.textContent = lives;

    if (level < levels.length) {
      const current = levels[level];

      missionText.textContent =
        `${current.name}: Reach ${current.target} points.`;

      const percentage = Math.min(
        100,
        (score / current.target) * 100
      );

      progressBar.style.width = percentage + "%";
    }
  }

  /* OVERLAY */
  function showOverlay(title, message, buttonText, mode) {
    overlayTitle.textContent = title;
    overlayText.textContent = message;
    mainButton.textContent = buttonText;

    buttonMode = mode;
    overlay.classList.remove("hidden");
  }

  function hideOverlay() {
    overlay.classList.add("hidden");
  }

  /* SOUND */
  function playTone(frequency, duration = 0.1) {
    if (!soundOn) return;

    try {
      const AudioClass =
        window.AudioContext || window.webkitAudioContext;

      if (!AudioClass) return;

      if (!audioContext) {
        audioContext = new AudioClass();
      }

      if (audioContext.state === "suspended") {
        audioContext.resume();
      }

      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();

      oscillator.type = "sine";
      oscillator.frequency.value = frequency;

      gain.gain.setValueAtTime(0.07, audioContext.currentTime);
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        audioContext.currentTime + duration
      );

      oscillator.connect(gain);
      gain.connect(audioContext.destination);

      oscillator.start();
      oscillator.stop(audioContext.currentTime + duration);

    } catch (error) {
      console.log("Sound is unavailable in this browser.");
    }
  }

  function toggleSound() {
    soundOn = !soundOn;

    soundButton.textContent =
      soundOn ? "♫ SOUND ON" : "♫ SOUND OFF";

    if (soundOn) playTone(600);
  }

  /* RESET GAME */
  function resetGame() {
    level = 0;
    score = 0;
    lives = 3;
    timeLeft = levels[0].time;

    particles = [];

    player.x = 450;

    updateHUD();
  }

  /* LOAD LEVEL */
  function loadLevel() {
    if (level >= levels.length) {
      finishGame();
      return;
    }

    const current = levels[level];

    particles = [];

    player.x = 450;

    timeLeft = current.time;
    spawnCounter = 0;
    timerCounter = 0;

    keys.left = false;
    keys.right = false;

    paused = false;
    running = true;

    pauseButton.textContent = "Ⅱ PAUSE";

    updateHUD();
    hideOverlay();

    lastTime = performance.now();
  }

  /* START / RESUME / NEXT LEVEL */
  function handleMainButton() {

    if (buttonMode === "start" || buttonMode === "restart") {
      resetGame();
      loadLevel();
      return;
    }

    if (buttonMode === "resume") {
      paused = false;
      running = true;

      pauseButton.textContent = "Ⅱ PAUSE";

      keys.left = false;
      keys.right = false;

      lastTime = performance.now();
      hideOverlay();
      return;
    }

    if (buttonMode === "next") {
      level++;
      loadLevel();
      return;
    }

    if (buttonMode === "again") {
      resetGame();
      loadLevel();
    }
  }

  /* PAUSE AND RESUME */
  function pauseGame() {

    if (!running && !paused) return;

    if (paused) {
      paused = false;
      running = true;

      pauseButton.textContent = "Ⅱ PAUSE";

      lastTime = performance.now();
      hideOverlay();

    } else {
      paused = true;
      running = false;

      keys.left = false;
      keys.right = false;

      pauseButton.textContent = "▶ RESUME";

      showOverlay(
        "MISSION PAUSED",
        "Your thermal detection mission is on hold.",
        "RESUME",
        "resume"
      );
    }
  }

  /* COMPLETE LEVEL */
  function completeLevel() {
    running = false;
    paused = false;

    keys.left = false;
    keys.right = false;

    playTone(850, 0.25);

    if (level < levels.length - 1) {
      showOverlay(
        "LEVEL COMPLETE!",
        `${levels[level].name} completed! Your score is ${score}.`,
        "NEXT LEVEL",
        "next"
      );

    } else {
      let bestScore = score;

      try {
        const oldBest = Number(
          localStorage.getItem("ceramicBolometerBest") || 0
        );

        bestScore = Math.max(score, oldBest);

        localStorage.setItem(
          "ceramicBolometerBest",
          String(bestScore)
        );

      } catch (error) {
        console.log("High score storage unavailable.");
      }

      showOverlay(
        "MISSION ACCOMPLISHED!",
        `You completed all three levels! Final score: ${score}. Best score: ${bestScore}.`,
        "PLAY AGAIN",
        "again"
      );
    }
  }

  /* GAME OVER */
  function endGame() {
    running = false;
    paused = false;

    keys.left = false;
    keys.right = false;

    showOverlay(
      "MISSION FAILED",
      "Your mission ended. Try again and collect more thermal energy.",
      "RESTART",
      "restart"
    );
  }

  /* SPAWN PARTICLES */
  function spawnParticle() {
    const isCold = Math.random() < 0.28;

    particles.push({
      x: 25 + Math.random() * 850,
      y: -20,
      radius: isCold ? 9 : 11,
      speed: levels[level].speed + Math.random() * 1.2,
      type: isCold ? "cold" : "heat",
      rotation: Math.random() * Math.PI * 2,
      pulse: Math.random() * 5
    });
  }

  /* DRAW BACKGROUND */
  function drawBackground() {
    const gradient = ctx.createLinearGradient(0, 0, 0, 520);

    gradient.addColorStop(0, "#0d2639");
    gradient.addColorStop(1, "#081421");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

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

    ctx.arc(
      450,
      35,
      28 + Math.sin(frame * 0.05) * 3,
      0,
      Math.PI * 2
    );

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

  /* DRAW PLAYER */
  function drawPlayer() {
    ctx.save();

    ctx.shadowColor = "#ffad56";
    ctx.shadowBlur = 22;

    const gradient = ctx.createLinearGradient(
      player.x - 50,
      player.y,
      player.x + 50,
      player.y + 30
    );

    gradient.addColorStop(0, "#ffdc92");
    gradient.addColorStop(0.5, "#e78c50");
    gradient.addColorStop(1, "#a74f3c");

    ctx.fillStyle = gradient;

    roundedRect(
      player.x - 50,
      player.y,
      player.width,
      player.height,
      12
    );

    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#fff0bd";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#542d29";
    ctx.beginPath();

    ctx.arc(
      player.x,
      player.y + 14,
      8,
      0,
      Math.PI * 2
    );

    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 10px Arial";
    ctx.textAlign = "center";
    ctx.fillText("SENSOR", player.x, player.y + 45);

    ctx.restore();
  }

  /* DRAW PARTICLES */
  function drawParticles() {
    particles.forEach(particle => {
      ctx.save();

      particle.rotation += 0.01;

      const isHeat = particle.type === "heat";

      ctx.translate(particle.x, particle.y);
      ctx.rotate(particle.rotation);

      ctx.shadowColor = isHeat ? "#ff7b35" : "#48c9ff";
      ctx.shadowBlur = 20;

      ctx.beginPath();

      ctx.arc(
        0,
        0,
        particle.radius + Math.sin(frame * 0.1 + particle.pulse),
        0,
        Math.PI * 2
      );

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

  /* DRAW GAME */
  function drawScene() {
    drawBackground();
    drawParticles();
    drawPlayer();
  }

  /* UPDATE GAME */
  function update(delta) {
    if (!running || paused) return;

    const step = Math.min(delta / 16.67, 2);

    if (keys.left) {
      player.x -= player.speed * step;
    }

    if (keys.right) {
      player.x += player.speed * step;
    }

    player.x = Math.max(55, Math.min(845, player.x));

    /* PARTICLE SPAWNING */
    spawnCounter += delta;

    if (spawnCounter >= levels[level].spawn) {
      spawnParticle();
      spawnCounter = 0;
    }

    /* PARTICLE MOVEMENT AND COLLISION */
    for (let i = particles.length - 1; i >= 0; i--) {
      const particle = particles[i];

      particle.y += particle.speed * step;

      const touching =
        particle.y + particle.radius >= player.y &&
        particle.y - particle.radius <= player.y + player.height &&
        Math.abs(particle.x - player.x) < 55;

      if (touching) {

        if (particle.type === "heat") {
          score += 10;
          playTone(620);
        } else {
          lives--;
          playTone(180);
        }

        particles.splice(i, 1);

        updateHUD();

        if (score >= levels[level].target) {
          completeLevel();
          return;
        }

        if (lives <= 0) {
          endGame();
          return;
        }

        continue;
      }

      if (particle.y > 540) {
        particles.splice(i, 1);
      }
    }

    /* COUNTDOWN TIMER */
    timerCounter += delta;

    if (timerCounter >= 1000) {
      const elapsed = Math.floor(timerCounter / 1000);

      timeLeft -= elapsed;
      timerCounter %= 1000;

      updateHUD();

      if (timeLeft <= 0) {
        timeLeft = 0;
        updateHUD();
        endGame();
      }
    }
  }

  /* MAIN ANIMATION LOOP */
  function gameLoop(timestamp) {
    const delta = lastTime
      ? Math.min(timestamp - lastTime, 100)
      : 16.67;

    lastTime = timestamp;

    frame++;

    update(delta);
    drawScene();

    requestAnimationFrame(gameLoop);
  }

  /* MOVE PLAYER WITH POINTER OR TOUCH */
  function movePlayerFromPointer(event) {
    const rect = canvas.getBoundingClientRect();

    const scaleX = canvas.width / rect.width;

    player.x = (event.clientX - rect.left) * scaleX;

    player.x = Math.max(55, Math.min(845, player.x));
  }

  canvas.addEventListener("pointerdown", event => {
    if (!running || paused) return;

    event.preventDefault();

    try {
      canvas.setPointerCapture(event.pointerId);
    } catch (error) {
      // Pointer capture may not be available.
    }

    movePlayerFromPointer(event);
  });

  canvas.addEventListener("pointermove", event => {
    if (!running || paused) return;

    if (event.pointerType === "mouse" && event.buttons !== 1) {
      return;
    }

    event.preventDefault();
    movePlayerFromPointer(event);
  });

  canvas.addEventListener("contextmenu", event => {
    event.preventDefault();
  });

  /* KEYBOARD CONTROLS */
  document.addEventListener("keydown", event => {
    const key = event.key.toLowerCase();

    if (
      key === "arrowleft" ||
      key === "arrowright" ||
      key === " "
    ) {
      event.preventDefault();
    }

    if (key === "arrowleft" || key === "a") {
      keys.left = true;
    }

    if (key === "arrowright" || key === "d") {
      keys.right = true;
    }

    if (key === "escape") {
      pauseGame();
    }
  });

  document.addEventListener("keyup", event => {
    const key = event.key.toLowerCase();

    if (key === "arrowleft" || key === "a") {
      keys.left = false;
    }

    if (key === "arrowright" || key === "d") {
      keys.right = false;
    }
  });

  /* MOBILE ARROW BUTTONS */
  function setupHoldButton(button, direction) {

    button.addEventListener("pointerdown", event => {
      event.preventDefault();

      if (!running || paused) return;

      keys[direction] = true;

      try {
        button.setPointerCapture(event.pointerId);
      } catch (error) {
        // Continue without pointer capture.
      }
    });

    const release = event => {
      keys[direction] = false;
    };

    button.addEventListener("pointerup", release);
    button.addEventListener("pointercancel", release);
    button.addEventListener("lostpointercapture", release);
    button.addEventListener("pointerleave", release);
  }

  setupHoldButton(leftButton, "left");
  setupHoldButton(rightButton, "right");

  /* CONNECT ALL MAIN BUTTONS */
  mainButton.addEventListener("click", handleMainButton);

  pauseButton.addEventListener("click", pauseGame);

  soundButton.addEventListener("click", toggleSound);

  /* INITIALIZE GAME */
  createStars();
  updateHUD();
  drawScene();

  showOverlay(
    "CERAMIC BOLOMETER",
    "Collect thermal energy and avoid cold interference. Calibrate your ceramic sensor to complete all three missions!",
    "START MISSION",
    "start"
  );

  requestAnimationFrame(gameLoop);

  console.log("Ceramic Bolometer initialized successfully!");
}

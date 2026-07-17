/* Main Application Controller & Interactive Logic */

// Application Config
const APP_CONFIG = {
  secretWord: "BIRTHDAY", // Word to guess (UPPERCASE)
  audioPath: "assets/music2.mp3",
  useVideo: true,
  videoUrl: "https://www.youtube.com/embed/-2nNgcwXCRI?autoplay=1",
  letterTitle: "Dear Ms.Tuong Vy,",
  letterContent: `Chúc mừng sinh nhật! 🎂✨



Trân trọng,`,
  letterSignature: "Thy Tran"
};

// State Variables
let guessedLetters = [];
let correctLettersCount = 0;
let synthInterval;
let audioContext;
let audioObj = null;
let isAudioPlaying = false;
const word = APP_CONFIG.secretWord.toUpperCase();

document.addEventListener("DOMContentLoaded", () => {
  initGameUI();
  setupEventListeners();
});

// 1. Initialize Password/Guessing Game UI
function initGameUI() {
  const wordDisplay = document.getElementById("word-display");
  const keyboard = document.getElementById("keyboard");
  
  // Clear any existing
  wordDisplay.innerHTML = "";
  keyboard.innerHTML = "";
  
  // Create slots for secret word letters
  for (let i = 0; i < word.length; i++) {
    const slot = document.createElement("div");
    slot.classList.add("letter-slot");
    slot.setAttribute("data-index", i);
    wordDisplay.appendChild(slot);
  }
  
  // Create Virtual Keyboard keys (A-Z)
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
  letters.forEach(letter => {
    const button = document.createElement("button");
    button.classList.add("key-btn");
    button.textContent = letter;
    button.addEventListener("click", () => handleKeyPress(letter, button));
    keyboard.appendChild(button);
  });
  
  // Also support physical keyboard inputs
  document.addEventListener("keydown", handlePhysicalKeyPress);
}

function handlePhysicalKeyPress(e) {
  const key = e.key.toUpperCase();
  if (/^[A-Z]$/.test(key)) {
    // Find virtual key button
    const buttons = document.querySelectorAll(".key-btn");
    let targetButton = null;
    buttons.forEach(btn => {
      if (btn.textContent === key) targetButton = btn;
    });
    
    if (targetButton && !targetButton.classList.contains("disabled")) {
      handleKeyPress(key, targetButton);
    }
  }
}

function handleKeyPress(letter, buttonEl) {
  buttonEl.classList.add("disabled");
  
  if (word.includes(letter)) {
    buttonEl.classList.add("correct");
    // Reveal letters in display slots
    for (let i = 0; i < word.length; i++) {
      if (word[i] === letter) {
        const slot = document.querySelector(`.letter-slot[data-index='${i}']`);
        slot.textContent = letter;
        slot.classList.add("filled");
        correctLettersCount++;
      }
    }
    
    // Play a tiny synth blip for correct guess
    playSynthTone(523.25, 0.1); // C5 tone
    
    // Check if won
    if (correctLettersCount === word.length) {
      handleWin();
    }
  } else {
    buttonEl.classList.add("wrong");
    playSynthTone(220, 0.15); // A3 error tone
    
    // Brief shake animation on slots
    const wordDisplay = document.getElementById("word-display");
    wordDisplay.style.animation = "none";
    setTimeout(() => {
      wordDisplay.style.animation = "shake 0.3s ease";
    }, 10);
  }
}

// Add CSS keyframe shake dynamic rule if not present
const styleSheet = document.styleSheets[0];
styleSheet.insertRule(`
  @keyframes shake {
    0%, 100% { transform: translateX(0); }
    20%, 60% { transform: translateX(-8px); }
    40%, 80% { transform: translateX(8px); }
  }
`, styleSheet.cssRules.length);

function handleWin() {
  document.removeEventListener("keydown", handlePhysicalKeyPress);
  
  // Confetti trigger
  triggerConfettiRain();
  
  const statusEl = document.getElementById("game-status");
  statusEl.textContent = "CHÍNH XÁC! ĐANG MỞ KHÓA...";
  
  setTimeout(() => {
    // Fade out game screen
    const gameScreen = document.getElementById("game-screen");
    gameScreen.classList.add("hidden");
    
    // Start WebGL Scene (which shows the Universe Planet)
    initThree();
    
    // Show Touch Hint Overlay
    const hintScreen = document.getElementById("touch-hint-screen");
    if (hintScreen) hintScreen.classList.add("show");
  }, 1200);
}

// Handler called when the user taps/clicks the 3D Universe Planet
window.onPlanetClicked = function() {
  // Hide Touch Hint Overlay
  const hintScreen = document.getElementById("touch-hint-screen");
  if (hintScreen) hintScreen.classList.remove("show");
  
  // Start camera zoom into photos after 1s (photos already emerged inside core)
  setTimeout(() => {
    const overlay = document.getElementById("caption-overlay");
    triggerPhotoZoom(
      // onCaptionShow
      (caption) => {
        const title = overlay.querySelector(".caption-title");
        const desc = overlay.querySelector(".caption-desc");
        title.textContent = caption.title;
        desc.textContent = caption.desc;
        overlay.classList.add("show");
      },
      // onCaptionHide
      () => {
        overlay.classList.remove("show");
      },
      // onComplete (All zoomed)
      () => {
        // Next: Gather photos back into planet
        setTimeout(() => {
          triggerPhotoGather(() => {
            // Next: Reveal "Open Letter" Button
            const actionContainer = document.getElementById("action-button-container");
            actionContainer.classList.add("show");
          });
        }, 1500);
      }
    );
  }, 1000);
};

// 2. Confetti Effects
function triggerConfettiRain() {
  const duration = 3 * 1000;
  const end = Date.now() + duration;

  (function frame() {
    confetti({
      particleCount: 4,
      angle: 60,
      spread: 55,
      origin: { x: 0 },
      colors: ['#ff6584', '#7b2cbf', '#00f2fe']
    });
    confetti({
      particleCount: 4,
      angle: 120,
      spread: 55,
      origin: { x: 1 },
      colors: ['#ff6584', '#7b2cbf', '#00f2fe']
    });

    if (Date.now() < end) {
      requestAnimationFrame(frame);
    }
  }());
}

// 3. Audio & Web Audio Synthesizer Fallback
function initAudio() {
  if (!audioContext) {
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
  }
  
  // Load the MP3 if not yet loaded
  if (!audioObj) {
    audioObj = new Audio(APP_CONFIG.audioPath);
    audioObj.loop = true;
    audioObj.preload = "auto";
    
    audioObj.addEventListener('error', (e) => {
      console.warn("MP3 load error:", e);
      audioObj = null;
    });
  }
}

function playBGM() {
  initAudio();
  isAudioPlaying = true;
  updateVisualizer(true);
  
  if (audioObj) {
    // Resume AudioContext if suspended (browser autoplay policy)
    if (audioContext && audioContext.state === 'suspended') {
      audioContext.resume();
    }
    audioObj.play().catch(e => {
      console.warn("Audio play blocked:", e);
    });
  }
}

// Export to window so three-scene.js can call it
window.playBGM = playBGM;
window.pauseBGM = pauseBGM;

function pauseBGM() {
  isAudioPlaying = false;
  updateVisualizer(false);
  
  if (audioObj) {
    audioObj.pause();
  } else {
    stopProceduralChimes();
  }
}

function toggleBGM() {
  if (isAudioPlaying) {
    pauseBGM();
  } else {
    playBGM();
  }
}

// Procedural synth chimes (disabled — MP3 is used instead)
function startProceduralChimes() {
  // No fallback synth. Only the MP3 file is played.
}

function stopProceduralChimes() {
  if (synthInterval) {
    clearTimeout(synthInterval);
    synthInterval = null;
  }
}

function playSynthTone(frequency, duration, type = 'triangle') {
  if (!audioContext) {
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
  }
  
  try {
    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();
    
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, audioContext.currentTime);
    
    gain.gain.setValueAtTime(0.15, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);
    
    osc.connect(gain);
    gain.connect(audioContext.destination);
    
    osc.start();
    osc.stop(audioContext.currentTime + duration);
  } catch(e) {
    console.error("Failed to play synth note: ", e);
  }
}

function updateVisualizer(playing) {
  const wave = document.getElementById("sound-wave");
  const playIcon = document.getElementById("audio-toggle-icon");
  
  if (playing) {
    wave.classList.remove("paused");
    playIcon.innerHTML = `<path fill="currentColor" d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/>`; // Pause symbol
  } else {
    wave.classList.add("paused");
    playIcon.innerHTML = `<path fill="currentColor" d="M8 5v14l11-7z"/>`; // Play symbol
  }
}

// 4. Typing Letter Sequence
function openLetter() {
  // Hide action button container
  const actionContainer = document.getElementById("action-button-container");
  actionContainer.classList.remove("show");
  
  // Hide the webgl canvas (optionally) to reveal letter cleanly
  const canvas = document.getElementById("webgl-canvas");
  canvas.style.opacity = "0.3";
  
  // Show Letter Screen container
  const letterScreen = document.getElementById("letter-screen");
  letterScreen.classList.add("show");
  
  // Trigger Envelope opening animations
  setTimeout(() => {
    const envelope = document.getElementById("envelope");
    envelope.classList.add("open");
    
    // Start background music only if not using video BGM
    if (!APP_CONFIG.useVideo) {
      playBGM();
    } else {
      // Pause ambient BGM so it doesn't clash with video audio
      pauseBGM();
      
      // Hide the audio control panel since video has its own controls
      const audioControl = document.querySelector(".audio-control-panel");
      if (audioControl) audioControl.style.display = "none";
    }
    
    // Run typewriter typewriter logic once envelope fully pulled out
    setTimeout(() => {
      startTypewriter();
    }, 1800);
  }, 500);
}

function startTypewriter() {
  const titleEl = document.getElementById("letter-title");
  const textEl = document.getElementById("letter-text");
  const signatureEl = document.getElementById("letter-signature");
  
  titleEl.textContent = APP_CONFIG.letterTitle;
  
  const content = APP_CONFIG.letterContent;
  let charIndex = 0;
  textEl.textContent = "";
  
  // Setup custom video if config calls for it
  if (APP_CONFIG.useVideo) {
    const videoContainer = document.getElementById("video-container");
    videoContainer.style.display = "block";
    
    // Populate video link
    const videoPlayer = document.getElementById("video-player");
    videoPlayer.src = APP_CONFIG.videoUrl;
  }
  
  function typeChar() {
    if (charIndex < content.length) {
      textEl.textContent += content[charIndex];
      charIndex++;
      
      // Sync short procedural keyboard chimes for realistic feeling
      if (charIndex % 3 === 0 && !audioObj) {
        playSynthTone(600 + Math.random() * 400, 0.05, 'sine');
      }
      
      // Auto-scroll paper down as text grows
      const paper = document.getElementById("letter-paper");
      paper.scrollTop = paper.scrollHeight;
      
      setTimeout(typeChar, 45); // typing speed
    } else {
      // Type signature
      signatureEl.textContent = APP_CONFIG.letterSignature;
      triggerConfettiRain(); // final party confetti
    }
  }
  
  typeChar();
}

function closeLetterAndReturnToPlanet() {
  // 1. Hide the letter screen
  const letterScreen = document.getElementById("letter-screen");
  letterScreen.classList.remove("show");
  
  // Reverse envelope state class
  const envelope = document.getElementById("envelope");
  envelope.classList.remove("open");
  
  // 2. Restore WebGL canvas opacity to full 1.0
  const canvas = document.getElementById("webgl-canvas");
  canvas.style.opacity = "1.0";
  
  // 3. Stop the YouTube video playback to prevent background audio clash
  const videoPlayer = document.getElementById("video-player");
  if (videoPlayer) {
    const currentSrc = videoPlayer.src;
    videoPlayer.src = "";
    videoPlayer.src = currentSrc;
  }
  
  // 4. Resume ambient BGM
  playBGM();
  
  // Restore the ambient audio control visualizer display
  const audioControl = document.querySelector(".audio-control-panel");
  if (audioControl) audioControl.style.display = "flex";
  
  // 5. Call WebGL handler to scale up the planet and enable manual drag rotation
  if (window.enablePlanetInteractiveMode) {
    window.enablePlanetInteractiveMode();
  }
}

function setupEventListeners() {
  // Action "Open Letter" Button
  const openLetterBtn = document.getElementById("open-letter-btn");
  openLetterBtn.addEventListener("click", openLetter);
  
  // Seal click opens letter as well
  const seal = document.getElementById("heart-seal");
  seal.addEventListener("click", openLetter);
  
  // BGM volume button
  const audioToggle = document.getElementById("audio-toggle");
  audioToggle.addEventListener("click", toggleBGM);
  
  // Close Letter buttons
  const closeBtnFloating = document.getElementById("close-letter-btn-floating");
  closeBtnFloating.addEventListener("click", closeLetterAndReturnToPlanet);
}

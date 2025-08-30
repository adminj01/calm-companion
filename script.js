// Global state management
let currentTheme = 'nature';
let currentFontSize = 'medium';
let breathingInterval = null;
let currentSound = null;
let soundTimer = null;
let isVoiceEnabled = true;
let speechSynthesis = window.speechSynthesis;
let currentSection = 'main';

// Affirmations database
const affirmations = [
  "You are stronger than you think and capable of amazing things.",
  "This feeling is temporary, and you will get through this.",
  "You are worthy of love, happiness, and peace.",
  "Every breath you take brings you closer to calm.",
  "You have overcome challenges before, and you will overcome this too.",
  "Your feelings are valid, and it's okay to take time for yourself.",
  "You are doing the best you can, and that is enough.",
  "Peace begins with taking one deep breath at a time.",
  "You are safe in this moment, and you are not alone.",
  "Your resilience is one of your greatest strengths."
];

// Nature sound data with multiple reliable sources
const natureSounds = {
  rain: { 
    name: "Gentle Rain", 
    emoji: "🌧️", 
    urls: [
      "https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3",
      "https://www.learningcontainer.com/wp-content/uploads/2020/02/Kalimba.mp3",
      "data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LNeSMFl"
    ],
    visual: "rain-visual",
    description: "Peaceful rainfall sounds"
  },
  forest: { 
    name: "Forest Ambience", 
    emoji: "🌲", 
    urls: [
      "https://cdn.pixabay.com/download/audio/2021/08/09/audio_12b0c7443c.mp3",
      "https://www.learningcontainer.com/wp-content/uploads/2020/02/Kalimba.mp3"
    ],
    visual: "forest-visual",
    description: "Deep forest sounds with birds and rustling"
  },
  ocean: { 
    name: "Ocean Waves", 
    emoji: "🌊", 
    urls: [
      "https://cdn.pixabay.com/download/audio/2022/02/22/audio_d1108ab07b.mp3",
      "https://www.learningcontainer.com/wp-content/uploads/2020/02/Kalimba.mp3"
    ],
    visual: "ocean-visual",
    description: "Gentle ocean waves on shore"
  },
  birds: { 
    name: "Bird Songs", 
    emoji: "🐦", 
    urls: [
      "https://cdn.pixabay.com/download/audio/2022/03/10/audio_4492a73a52.mp3",
      "https://www.learningcontainer.com/wp-content/uploads/2020/02/Kalimba.mp3"
    ],
    visual: "birds-visual",
    description: "Morning bird chorus"
  },
  wind: { 
    name: "Gentle Wind", 
    emoji: "💨", 
    urls: [
      "https://cdn.pixabay.com/download/audio/2021/11/23/audio_d0ce3f7d5b.mp3",
      "https://www.learningcontainer.com/wp-content/uploads/2020/02/Kalimba.mp3"
    ],
    visual: "wind-visual",
    description: "Soft wind through trees"
  },
  whitenoise: {
    name: "White Noise",
    emoji: "🌪️",
    urls: [
      "data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj",
      "https://www.learningcontainer.com/wp-content/uploads/2020/02/Kalimba.mp3"
    ],
    visual: "whitenoise-visual",
    description: "Calming white noise for focus",
    generated: true // This will be generated using Web Audio API
  }
};

// Audio elements for nature sounds
let currentAudio = null;
let audioElements = {};

// Initialize the app
document.addEventListener('DOMContentLoaded', function() {
  loadUserPreferences();
  setupAccessibility();
  preloadAudioFiles();
});

function preloadAudioFiles() {
  // Preload audio files for better performance
  Object.keys(natureSounds).forEach(soundType => {
    const sound = natureSounds[soundType];
    
    if (sound.generated) {
      // Generate white noise or other synthetic sounds
      audioElements[soundType] = createGeneratedSound(soundType);
    } else {
      const audio = new Audio();
      audio.loop = true;
      audio.volume = 0.5;
      audio.crossOrigin = "anonymous";
      
      // Try multiple URLs with fallback
      let urlIndex = 0;
      const tryNextUrl = () => {
        if (urlIndex < sound.urls.length) {
          audio.src = sound.urls[urlIndex];
          urlIndex++;
        } else {
          console.log(`All audio sources failed for ${soundType}`);
          // Create fallback generated sound
          audioElements[soundType] = createGeneratedSound(soundType);
        }
      };
      
      audio.onerror = tryNextUrl;
      audio.oncanplaythrough = () => {
        console.log(`Audio loaded successfully for ${soundType}`);
      };
      
      tryNextUrl();
      audioElements[soundType] = audio;
    }
  });
}

function createGeneratedSound(soundType) {
  // Create Web Audio API generated sounds as fallback
  if (!audioContext) {
    try {
      audioContext = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
      console.log('Web Audio not supported');
      return null;
    }
  }
  
  const oscillator = audioContext.createOscillator();
  const gainNode = audioContext.createGain();
  
  switch(soundType) {
    case 'whitenoise':
      // Create white noise
      const bufferSize = 4096;
      const noiseBuffer = audioContext.createBuffer(1, bufferSize, audioContext.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }
      const whiteNoise = audioContext.createBufferSource();
      whiteNoise.buffer = noiseBuffer;
      whiteNoise.loop = true;
      whiteNoise.connect(gainNode);
      gainNode.connect(audioContext.destination);
      gainNode.gain.value = 0.3;
      return { play: () => whiteNoise.start(), pause: () => whiteNoise.stop() };
    
    default:
      // Create simple tone as fallback
      oscillator.frequency.value = 200;
      oscillator.type = 'sine';
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      gainNode.gain.value = 0.1;
      return { play: () => oscillator.start(), pause: () => oscillator.stop() };
  }
}

// Navigation functions
function showMainMenu() {
  const sections = document.querySelectorAll('.section');
  sections.forEach(section => section.classList.add('hidden'));
  
  document.querySelector('.tool-buttons').style.display = 'block';
  document.querySelector('main p').style.display = 'block';
  document.querySelector('.back-to-menu').classList.add('hidden');
  
  currentSection = 'main';
  stopAllActivities();
}

function showSection(sectionId) {
  showMainMenu();
  
  document.querySelector('.tool-buttons').style.display = 'none';
  document.querySelector('main p').style.display = 'none';
  document.getElementById(sectionId).classList.remove('hidden');
  document.querySelector('.back-to-menu').classList.remove('hidden');
  
  currentSection = sectionId;
}

function stopAllActivities() {
  stopBreathing();
  stopAllSounds();
  stopAllGames();
}

// Enhanced theme management
function setVibe(vibe) {
  currentTheme = vibe;
  applyTheme(vibe);
  document.getElementById('vibe-selector').classList.add('hidden');
  document.getElementById('app').classList.remove('hidden');
  
  const themeSelector = document.getElementById('theme-selector');
  themeSelector.value = vibe;
  
  saveUserPreferences();
  
  const app = document.getElementById('app');
  app.style.opacity = '0';
  app.style.transform = 'translateY(20px)';
  
  setTimeout(() => {
    app.style.transition = 'all 0.5s ease';
    app.style.opacity = '1';
    app.style.transform = 'translateY(0)';
  }, 100);
}

function changeTheme(theme) {
  currentTheme = theme;
  applyTheme(theme);
  saveUserPreferences();
}

function applyTheme(theme) {
  // Remove all theme classes
  const themes = ['nature', 'pastel', 'cool', 'sunset', 'ocean', 'forest', 'midnight'];
  themes.forEach(t => document.body.classList.remove(t));
  
  // Apply new theme
  document.body.className = `${theme} font-${currentFontSize}`;
  
  // Add theme-specific effects
  addThemeEffects(theme);
}

function addThemeEffects(theme) {
  // Remove existing effect elements
  const existingEffects = document.querySelectorAll('.theme-effect');
  existingEffects.forEach(effect => effect.remove());
  
  // Add theme-specific particle effects
  if (theme === 'ocean') {
    createBubbles();
  } else if (theme === 'forest') {
    createFloatingLeaves();
  } else if (theme === 'midnight') {
    createStars();
  }
}

// Font size management
function changeFontSize(size) {
  currentFontSize = size;
  
  // Update font size class
  const fontSizes = ['small', 'medium', 'large', 'xl'];
  fontSizes.forEach(s => document.body.classList.remove(`font-${s}`));
  document.body.classList.add(`font-${size}`);
  
  // Update active button
  const fontButtons = document.querySelectorAll('.font-btn');
  fontButtons.forEach(btn => btn.classList.remove('active'));
  document.querySelector(`[data-size="${size}"]`).classList.add('active');
  
  // Save preference
  saveUserPreferences();
  
  // Add feedback animation
  const activeBtn = document.querySelector(`[data-size="${size}"]`);
  activeBtn.style.transform = 'scale(1.2)';
  setTimeout(() => {
    activeBtn.style.transform = '';
  }, 200);
}

// Enhanced breathing exercises with multiple patterns
function showBreathingOptions() {
  showSection('breathing-section');
}

function startBreathing(type = 'box', duration = 4) {
  if (breathingInterval) {
    clearInterval(breathingInterval);
  }

  const box = document.getElementById("breathing-box");
  const circle = document.getElementById("breathing-circle");
  const text = document.getElementById("breathing-text");

  box.classList.remove("hidden");
  
  let patterns = {
    box: {
      phases: [
        { action: "Breathe in...", duration: 4000 },
        { action: "Hold...", duration: 4000 },
        { action: "Breathe out...", duration: 4000 },
        { action: "Hold...", duration: 4000 }
      ]
    },
    deep: {
      phases: [
        { action: "Breathe in slowly...", duration: 4000 },
        { action: "Hold gently...", duration: 2000 },
        { action: "Breathe out completely...", duration: 6000 }
      ]
    },
    calm: {
      phases: [
        { action: "Breathe in...", duration: 4000 },
        { action: "Hold...", duration: 7000 },
        { action: "Breathe out slowly...", duration: 8000 }
      ]
    }
  };
  
  if (type === 'custom') {
    const customDuration = prompt("Enter breathing duration in seconds (default: 4):");
    const parsedDuration = parseInt(customDuration) || 4;
    patterns.custom = {
      phases: [
        { action: "Breathe in...", duration: parsedDuration * 1000 },
        { action: "Hold...", duration: parsedDuration * 1000 },
        { action: "Breathe out...", duration: parsedDuration * 1000 },
        { action: "Rest...", duration: parsedDuration * 1000 }
      ]
    };
    type = 'custom';
  }
  
  const pattern = patterns[type];
  let phaseIndex = 0;
  
  function nextPhase() {
    const phase = pattern.phases[phaseIndex];
    text.textContent = phase.action;
    
    // Voice guidance
    if (isVoiceEnabled && speechSynthesis) {
      const utterance = new SpeechSynthesisUtterance(phase.action);
      utterance.rate = 0.8;
      utterance.volume = 0.6;
      speechSynthesis.speak(utterance);
    }
    
    circle.className = '';
    circle.classList.add(`phase-${phaseIndex}`);
    
    phaseIndex = (phaseIndex + 1) % pattern.phases.length;
    
    breathingInterval = setTimeout(nextPhase, phase.duration);
  }
  
  nextPhase();
}

function toggleVoiceGuidance() {
  isVoiceEnabled = !isVoiceEnabled;
  const toggle = document.getElementById('voice-toggle');
  toggle.textContent = `🔊 Voice Guide: ${isVoiceEnabled ? 'ON' : 'OFF'}`;
  
  if (!isVoiceEnabled && speechSynthesis) {
    speechSynthesis.cancel();
  }
}

function stopBreathing() {
  if (breathingInterval) {
    clearInterval(breathingInterval);
    breathingInterval = null;
  }
  
  const box = document.getElementById("breathing-box");
  box.classList.add("hidden");
  
  if (speechSynthesis) {
    speechSynthesis.cancel();
  }
}

// Emergency tools
function showEmergencyTools() {
  showSection('emergency-section');
  
  const section = document.getElementById('emergency-section');
  section.style.animation = 'breathe 3s ease-in-out infinite';
}

function startIceBreaker() {
  const content = document.querySelector('#emergency-section');
  content.innerHTML = `
    <h2>🧊 Ice Breaker Technique</h2>
    <div class="emergency-message">
      <p><strong>Hold an ice cube or splash cold water on your face</strong></p>
      <p>This activates your body's "dive response" and quickly calms your nervous system.</p>
    </div>
    <div class="ice-timer">
      <div id="ice-countdown" style="font-size: 3rem; font-weight: bold;">30</div>
      <p>seconds remaining</p>
      <button onclick="stopIceBreaker()" class="emergency-tool">I Feel Better</button>
    </div>
  `;
  
  let countdown = 30;
  const timer = setInterval(() => {
    countdown--;
    const countdownEl = document.getElementById('ice-countdown');
    if (countdownEl) {
      countdownEl.textContent = countdown;
    }
    
    if (countdown <= 0) {
      clearInterval(timer);
      showEmergencyCompletion();
    }
  }, 1000);
}

function stopIceBreaker() {
  showEmergencyCompletion();
}

function start54321() {
  const techniques = [
    { step: 1, sense: "SIGHT", prompt: "Name 5 things you can see around you", count: 5 },
    { step: 2, sense: "TOUCH", prompt: "Name 4 things you can touch", count: 4 },
    { step: 3, sense: "SOUND", prompt: "Name 3 things you can hear", count: 3 },
    { step: 4, sense: "SMELL", prompt: "Name 2 things you can smell", count: 2 },
    { step: 5, sense: "TASTE", prompt: "Name 1 thing you can taste", count: 1 }
  ];
  
  let currentStep = 0;
  
  function showStep() {
    const technique = techniques[currentStep];
    const content = document.querySelector('#emergency-section');
    
    content.innerHTML = `
      <h2>🔢 5-4-3-2-1 Grounding</h2>
      <div class="grounding-step">
        <h3>Step ${technique.step}: ${technique.sense}</h3>
        <p>${technique.prompt}</p>
        <div id="inputs-container">
          ${Array.from({length: technique.count}, (_, i) => 
            `<input type="text" class="grounding-input" placeholder="${technique.sense.toLowerCase()} ${i + 1}...">`
          ).join('')}
        </div>
        <button onclick="next54321Step()" class="emergency-tool">Next</button>
      </div>
    `;
  }
  
  window.next54321Step = function() {
    currentStep++;
    if (currentStep < techniques.length) {
      showStep();
    } else {
      showGroundingCompletion();
    }
  };
  
  showStep();
}

function startRapidBreathing() {
  showBreathingOptions();
  setTimeout(() => {
    startBreathing('deep', 3);
  }, 500);
}

function showEmergencyContacts() {
  const content = document.querySelector('#emergency-section');
  content.innerHTML = `
    <h2>📞 Emergency Resources</h2>
    <div class="emergency-contacts">
      <div class="contact-item">
        <div>
          <strong>Crisis Text Line</strong><br>
          Text HOME to 741741
        </div>
        <button class="contact-btn" onclick="copyToClipboard('741741')">Copy</button>
      </div>
      <div class="contact-item">
        <div>
          <strong>National Suicide Prevention Lifeline</strong><br>
          988 or 1-800-273-8255
        </div>
        <button class="contact-btn" onclick="copyToClipboard('988')">Copy</button>
      </div>
      <div class="contact-item">
        <div>
          <strong>Emergency Services</strong><br>
          Call 911
        </div>
        <button class="contact-btn" onclick="window.open('tel:911')">Call</button>
      </div>
    </div>
    <p style="text-align: center; margin-top: 2rem;">
      <strong>You are not alone. Help is available 24/7.</strong>
    </p>
  `;
}

function copyToClipboard(text) {
  navigator.clipboard.writeText(text).then(() => {
    alert('Copied to clipboard!');
  });
}

function showEmergencyCompletion() {
  const content = document.querySelector('#emergency-section');
  content.innerHTML = `
    <h2>✅ Well Done</h2>
    <div class="emergency-message">
      <p><strong>You've taken a positive step towards feeling better.</strong></p>
      <p>How are you feeling now?</p>
    </div>
    <div class="emergency-tools">
      <button onclick="showBreathingOptions()" class="emergency-tool">Continue with Breathing</button>
      <button onclick="showNatureSounds()" class="emergency-tool">Listen to Nature Sounds</button>
      <button onclick="showMainMenu()" class="emergency-tool">Back to Main Menu</button>
    </div>
  `;
}

// Enhanced grounding exercises
function startGrounding() {
  showSection('grounding-section');
}

// Body Scan grounding technique
function startBodyScan() {
  const content = document.querySelector('#grounding-content');
  const bodyParts = [
    'your toes', 'your feet', 'your ankles', 'your calves', 'your knees',
    'your thighs', 'your hips', 'your lower back', 'your abdomen',
    'your chest', 'your shoulders', 'your arms', 'your hands',
    'your neck', 'your jaw', 'your face', 'your head'
  ];
  
  let currentPart = 0;
  
  content.innerHTML = `
    <h3>🧘 Body Scan Meditation</h3>
    <p>Focus your attention on each part of your body, starting from your toes and moving upward.</p>
    <div class="grounding-progress">
      <div class="progress-bar">
        <div class="progress-fill" style="width: 0%"></div>
      </div>
      <p>Progress: <span id="body-progress">0</span>/${bodyParts.length}</p>
    </div>
    <div class="body-part" id="current-body-part">
      <h4>Focus on ${bodyParts[currentPart]}</h4>
      <p>Notice any sensations, tension, or warmth. Take 10 seconds to breathe into this area.</p>
      <button onclick="nextBodyPart()" class="grounding-option">Next ✓</button>
    </div>
  `;
  
  window.nextBodyPart = function() {
    currentPart++;
    const progressPercent = (currentPart / bodyParts.length) * 100;
    document.querySelector('.progress-fill').style.width = progressPercent + '%';
    document.getElementById('body-progress').textContent = currentPart;
    
    if (currentPart < bodyParts.length) {
      document.querySelector('#current-body-part h4').textContent = `Focus on ${bodyParts[currentPart]}`;
    } else {
      completedBodyScan();
    }
  };
  
  function completedBodyScan() {
    content.innerHTML = `
      <h3>✨ Body Scan Complete</h3>
      <div class="grounding-step">
        <p><strong>Wonderful! You've completed a full body scan.</strong></p>
        <p>Notice how your body feels now - more relaxed and grounded.</p>
        <button onclick="startBodyScan()" class="grounding-option">Repeat Body Scan</button>
        <button onclick="startGrounding()" class="grounding-option">Back to Grounding</button>
      </div>
    `;
  }
}

// Breathing Anchor technique
function startBreathingAnchor() {
  const content = document.querySelector('#grounding-content');
  let breathCount = 0;
  let isInhaling = true;
  
  content.innerHTML = `
    <h3>⚓ Breathing Anchor</h3>
    <p>Use your breath as an anchor to the present moment. Follow the circle's movement.</p>
    <div class="breathing-guide">
      <div class="breath-circle" id="anchor-circle">Breathe</div>
      <p id="breath-instruction">Click to start</p>
      <div class="grounding-progress">
        <p>Breath Count: <span id="breath-count">0</span>/10</p>
      </div>
      <button onclick="startAnchorBreathing()" class="grounding-option">Start</button>
      <button onclick="stopAnchorBreathing()" class="grounding-option">Stop</button>
    </div>
  `;
  
  let anchorInterval;
  
  window.startAnchorBreathing = function() {
    breathCount = 0;
    isInhaling = true;
    updateBreathDisplay();
    
    anchorInterval = setInterval(() => {
      if (isInhaling) {
        document.getElementById('anchor-circle').className = 'breath-circle inhale';
        document.getElementById('breath-instruction').textContent = 'Breathe in slowly...';
        if (isVoiceEnabled && speechSynthesis) {
          const utterance = new SpeechSynthesisUtterance('Breathe in');
          utterance.rate = 0.8;
          speechSynthesis.speak(utterance);
        }
      } else {
        document.getElementById('anchor-circle').className = 'breath-circle exhale';
        document.getElementById('breath-instruction').textContent = 'Breathe out gently...';
        if (isVoiceEnabled && speechSynthesis) {
          const utterance = new SpeechSynthesisUtterance('Breathe out');
          utterance.rate = 0.8;
          speechSynthesis.speak(utterance);
        }
        breathCount++;
        updateBreathDisplay();
      }
      
      isInhaling = !isInhaling;
      
      if (breathCount >= 10) {
        clearInterval(anchorInterval);
        completedBreathingAnchor();
      }
    }, 3000);
  };
  
  window.stopAnchorBreathing = function() {
    if (anchorInterval) {
      clearInterval(anchorInterval);
      document.getElementById('anchor-circle').className = 'breath-circle';
      document.getElementById('breath-instruction').textContent = 'Click to start';
    }
  };
  
  function updateBreathDisplay() {
    document.getElementById('breath-count').textContent = breathCount;
  }
  
  function completedBreathingAnchor() {
    content.innerHTML = `
      <h3>⚓ Anchoring Complete</h3>
      <div class="grounding-step">
        <p><strong>Excellent! You've anchored yourself with 10 mindful breaths.</strong></p>
        <p>Feel how your breath connects you to this present moment.</p>
        <button onclick="startBreathingAnchor()" class="grounding-option">Practice Again</button>
        <button onclick="startGrounding()" class="grounding-option">Back to Grounding</button>
      </div>
    `;
  }
}

// Mindful Observation technique
function startMindfulObservation() {
  const content = document.querySelector('#grounding-content');
  let timeLeft = 60;
  let observationTimer;
  
  content.innerHTML = `
    <h3>👁️ Mindful Observation</h3>
    <p>Choose one object in your environment and observe it mindfully for 1 minute.</p>
    <div class="observation-timer">
      <div id="observation-countdown">${timeLeft}</div>
      <p>seconds remaining</p>
    </div>
    <div class="grounding-step">
      <p><strong>Observe your chosen object:</strong></p>
      <ul style="text-align: left; max-width: 300px; margin: 0 auto;">
        <li>What color is it?</li>
        <li>What texture does it have?</li>
        <li>What shape and size?</li>
        <li>How does light affect it?</li>
        <li>What details do you notice?</li>
      </ul>
      <button onclick="startObservationTimer()" class="grounding-option">Start Observation</button>
    </div>
  `;
  
  window.startObservationTimer = function() {
    observationTimer = setInterval(() => {
      timeLeft--;
      document.getElementById('observation-countdown').textContent = timeLeft;
      
      if (timeLeft <= 0) {
        clearInterval(observationTimer);
        completedObservation();
      }
    }, 1000);
  };
  
  function completedObservation() {
    content.innerHTML = `
      <h3>👁️ Observation Complete</h3>
      <div class="grounding-step">
        <p><strong>Beautiful mindful observation!</strong></p>
        <p>Notice how focused attention brings you into the present moment.</p>
        <button onclick="startMindfulObservation()" class="grounding-option">Observe Again</button>
        <button onclick="startGrounding()" class="grounding-option">Back to Grounding</button>
      </div>
    `;
  }
}

// Progressive Muscle Relaxation
function startProgressiveMuscle() {
  const content = document.querySelector('#grounding-content');
  const muscleGroups = [
    'your fists (clench tight)', 'your arms (tense your biceps)',
    'your shoulders (lift to your ears)', 'your face (scrunch tight)',
    'your chest (take a deep breath)', 'your stomach (tighten abs)',
    'your legs (straighten and tense)', 'your feet (point and flex)'
  ];
  
  let currentGroup = 0;
  
  content.innerHTML = `
    <h3>💪 Progressive Muscle Relaxation</h3>
    <p>Tense each muscle group for 5 seconds, then release and notice the relaxation.</p>
    <div class="grounding-progress">
      <div class="progress-bar">
        <div class="progress-fill" style="width: 0%"></div>
      </div>
      <p>Progress: <span id="muscle-progress">0</span>/${muscleGroups.length}</p>
    </div>
    <div class="body-part" id="current-muscle-group">
      <h4>Tense ${muscleGroups[currentGroup]}</h4>
      <p>Hold for 5 seconds, then release and feel the relaxation.</p>
      <button onclick="nextMuscleGroup()" class="grounding-option">Done - Next ✓</button>
    </div>
  `;
  
  window.nextMuscleGroup = function() {
    currentGroup++;
    const progressPercent = (currentGroup / muscleGroups.length) * 100;
    document.querySelector('.progress-fill').style.width = progressPercent + '%';
    document.getElementById('muscle-progress').textContent = currentGroup;
    
    if (currentGroup < muscleGroups.length) {
      document.querySelector('#current-muscle-group h4').textContent = `Tense ${muscleGroups[currentGroup]}`;
    } else {
      completedMuscleRelaxation();
    }
  };
  
  function completedMuscleRelaxation() {
    content.innerHTML = `
      <h3>💪 Muscle Relaxation Complete</h3>
      <div class="grounding-step">
        <p><strong>Excellent work! You've released tension throughout your body.</strong></p>
        <p>Notice the difference between tension and relaxation in your muscles.</p>
        <button onclick="startProgressiveMuscle()" class="grounding-option">Repeat Exercise</button>
        <button onclick="startGrounding()" class="grounding-option">Back to Grounding</button>
      </div>
    `;
  }
}

// Color Grounding technique
function startColorGrounding() {
  const content = document.querySelector('#grounding-content');
  const colors = ['red', 'blue', 'green', 'yellow', 'purple', 'orange', 'pink', 'brown'];
  let currentColorIndex = 0;
  let foundItems = [];
  
  content.innerHTML = `
    <h3>🎨 Color Grounding</h3>
    <p>Find objects around you that match each color. This connects you to your environment.</p>
    <div class="grounding-step">
      <h4 style="color: ${colors[currentColorIndex]};">Find something ${colors[currentColorIndex].toUpperCase()}</h4>
      <input type="text" class="grounding-input" placeholder="What ${colors[currentColorIndex]} object do you see?" id="color-input">
      <button onclick="addColorItem()" class="grounding-option">Add Item</button>
    </div>
    <div id="found-items">
      <h4>Items Found:</h4>
      <ul id="items-list"></ul>
    </div>
  `;
  
  window.addColorItem = function() {
    const input = document.getElementById('color-input');
    const item = input.value.trim();
    
    if (item) {
      foundItems.push(`${colors[currentColorIndex]}: ${item}`);
      updateItemsList();
      
      currentColorIndex++;
      if (currentColorIndex < colors.length) {
        nextColor();
      } else {
        completedColorGrounding();
      }
    }
  };
  
  function nextColor() {
    document.querySelector('.grounding-step h4').textContent = `Find something ${colors[currentColorIndex].toUpperCase()}`;
    document.querySelector('.grounding-step h4').style.color = colors[currentColorIndex];
    document.getElementById('color-input').placeholder = `What ${colors[currentColorIndex]} object do you see?`;
    document.getElementById('color-input').value = '';
  }
  
  function updateItemsList() {
    const list = document.getElementById('items-list');
    list.innerHTML = foundItems.map(item => `<li>${item}</li>`).join('');
  }
  
  function completedColorGrounding() {
    content.innerHTML = `
      <h3>🎨 Color Grounding Complete</h3>
      <div class="grounding-step">
        <p><strong>Wonderful! You've connected with your environment through colors.</strong></p>
        <div id="found-items">
          <h4>Your Color Journey:</h4>
          <ul>${foundItems.map(item => `<li>${item}</li>`).join('')}</ul>
        </div>
        <button onclick="startColorGrounding()" class="grounding-option">Try Again</button>
        <button onclick="startGrounding()" class="grounding-option">Back to Grounding</button>
      </div>
    `;
  }
}

function showGroundingCompletion() {
  const content = document.querySelector('#grounding-section');
  content.innerHTML = `
    <h2>🌍 Grounding Complete</h2>
    <div class="grounding-step">
      <p><strong>Excellent work! You've successfully grounded yourself.</strong></p>
      <p>Notice how you feel more present and centered now.</p>
      <button onclick="showMainMenu()" class="emergency-tool">Continue to Main Menu</button>
    </div>
  `;
}

// Quick Grounding Functions
function showQuickGrounding() {
  showSection('quick-grounding-section');
}

function start30SecondGround() {
  const content = document.querySelector('#quick-grounding-content');
  let timeLeft = 30;
  
  content.innerHTML = `
    <div class="live-feedback">
      <h3>⏱️ 30-Second Reset</h3>
      <p>Take 30 seconds to ground yourself in this moment</p>
      <div class="countdown-circle" id="countdown-display">
        <span id="countdown-number">${timeLeft}</span>
      </div>
      <p id="grounding-instruction">Take a deep breath and feel your feet on the ground</p>
      <button onclick="skip30Second()" class="quick-option">Skip ⏭️</button>
    </div>
  `;
  
  const instructions = [
    "Feel your feet touching the ground",
    "Notice your breathing naturally flowing",
    "Feel the air around your skin",
    "Listen to the sounds around you",
    "Notice you are safe in this moment",
    "Feel your body supported and stable"
  ];
  
  let instructionIndex = 0;
  
  const countdown = setInterval(() => {
    timeLeft--;
    const countdownElement = document.getElementById('countdown-number');
    const circleElement = document.getElementById('countdown-display');
    const instructionElement = document.getElementById('grounding-instruction');
    
    if (countdownElement) {
      countdownElement.textContent = timeLeft;
      
      // Update circle progress
      const progress = ((30 - timeLeft) / 30) * 360;
      circleElement.style.background = `conic-gradient(#667eea ${progress}deg, rgba(255, 255, 255, 0.2) ${progress}deg)`;
      
      // Change instruction every 5 seconds
      if (timeLeft % 5 === 0 && instructionIndex < instructions.length - 1) {
        instructionIndex++;
        instructionElement.textContent = instructions[instructionIndex];
      }
    }
    
    if (timeLeft <= 0) {
      clearInterval(countdown);
      complete30SecondGround();
    }
  }, 1000);
  
  window.skip30Second = function() {
    clearInterval(countdown);
    complete30SecondGround();
  };
  
  // Voice guidance
  if (isVoiceEnabled && speechSynthesis) {
    const utterance = new SpeechSynthesisUtterance("Let's take 30 seconds to ground yourself. " + instructions[0]);
    utterance.rate = 0.8;
    speechSynthesis.speak(utterance);
  }
}

function complete30SecondGround() {
  const content = document.querySelector('#quick-grounding-content');
  content.innerHTML = `
    <div class="live-feedback">
      <h3>✨ 30-Second Reset Complete</h3>
      <div class="success-check">✓</div>
      <p><strong>Perfect! You've taken a moment to ground yourself.</strong></p>
      <p>Notice how you feel more present and centered now.</p>
      <button onclick="start30SecondGround()" class="quick-option">Repeat</button>
      <button onclick="showQuickGrounding()" class="quick-option">Back to Options</button>
    </div>
  `;
}

function startRealTimeBreathing() {
  const content = document.querySelector('#quick-grounding-content');
  
  content.innerHTML = `
    <div class="live-feedback">
      <h3>🫁 Live Breathing Guide</h3>
      <p>Follow the circle's movement with your breath</p>
      <div class="real-time-breath" id="live-breath-circle">
        <span id="breath-instruction">Breathe</span>
      </div>
      <div style="margin-top: 1rem;">
        <button onclick="pauseLiveBreathing()" class="quick-option" id="pause-btn">Pause</button>
        <button onclick="stopLiveBreathing()" class="quick-option">Stop</button>
      </div>
    </div>
  `;
  
  let isBreathing = true;
  let breathPhase = 'inhale';
  
  const breathePattern = () => {
    if (!isBreathing) return;
    
    const circle = document.getElementById('live-breath-circle');
    const instruction = document.getElementById('breath-instruction');
    
    if (breathPhase === 'inhale') {
      if (circle) {
        circle.style.transform = 'scale(1.3)';
        circle.style.background = 'radial-gradient(circle, rgba(102, 126, 234, 0.4), rgba(102, 126, 234, 0.2))';
        instruction.textContent = 'Breathe In';
      }
      
      if (isVoiceEnabled && speechSynthesis && Math.random() < 0.3) {
        const utterance = new SpeechSynthesisUtterance('Breathe in');
        utterance.rate = 0.8;
        utterance.volume = 0.5;
        speechSynthesis.speak(utterance);
      }
      
      breathPhase = 'exhale';
    } else {
      if (circle) {
        circle.style.transform = 'scale(0.9)';
        circle.style.background = 'radial-gradient(circle, rgba(118, 75, 162, 0.4), rgba(118, 75, 162, 0.2))';
        instruction.textContent = 'Breathe Out';
      }
      
      breathPhase = 'inhale';
    }
    
    setTimeout(breathePattern, 3000);
  };
  
  breathePattern();
  
  window.pauseLiveBreathing = function() {
    isBreathing = !isBreathing;
    const pauseBtn = document.getElementById('pause-btn');
    if (pauseBtn) {
      pauseBtn.textContent = isBreathing ? 'Pause' : 'Resume';
    }
    if (isBreathing) {
      breathePattern();
    }
  };
  
  window.stopLiveBreathing = function() {
    isBreathing = false;
    showQuickGrounding();
  };
}

function startInstantFocus() {
  const content = document.querySelector('#quick-grounding-content');
  
  content.innerHTML = `
    <div class="live-feedback">
      <h3>🎯 Instant Focus</h3>
      <p>Focus on the pulsing dot for 10 seconds</p>
      <div style="margin: 2rem 0;">
        <div class="focus-dot"></div>
      </div>
      <p id="focus-instruction">Keep your eyes on the dot and breathe naturally</p>
      <div id="focus-timer">10</div>
      <button onclick="skipFocus()" class="quick-option">Skip</button>
    </div>
  `;
  
  let focusTime = 10;
  
  const focusCountdown = setInterval(() => {
    focusTime--;
    const timerElement = document.getElementById('focus-timer');
    if (timerElement) {
      timerElement.textContent = focusTime;
    }
    
    if (focusTime <= 0) {
      clearInterval(focusCountdown);
      completeFocus();
    }
  }, 1000);
  
  window.skipFocus = function() {
    clearInterval(focusCountdown);
    completeFocus();
  };
  
  if (isVoiceEnabled && speechSynthesis) {
    const utterance = new SpeechSynthesisUtterance("Focus on the dot and breathe naturally");
    utterance.rate = 0.8;
    speechSynthesis.speak(utterance);
  }
}

function completeFocus() {
  const content = document.querySelector('#quick-grounding-content');
  content.innerHTML = `
    <div class="live-feedback">
      <h3>🎯 Focus Complete</h3>
      <div class="success-check">✓</div>
      <p><strong>Great focus! You've centered your attention.</strong></p>
      <p>This simple practice helps calm your mind and ground you in the present.</p>
      <button onclick="startInstantFocus()" class="quick-option">Focus Again</button>
      <button onclick="showQuickGrounding()" class="quick-option">Back to Options</button>
    </div>
  `;
}

function startSafetyAffirmation() {
  const content = document.querySelector('#quick-grounding-content');
  
  const safetyAffirmations = [
    "I am safe in this moment",
    "This feeling will pass",
    "I am stronger than I know",
    "I have survived difficult moments before",
    "I am not alone in this",
    "I can handle whatever comes my way",
    "I am worthy of peace and calm",
    "My feelings are valid and temporary"
  ];
  
  const randomAffirmation = safetyAffirmations[Math.floor(Math.random() * safetyAffirmations.length)];
  
  content.innerHTML = `
    <div class="live-feedback">
      <h3>🛡️ Safety Reminder</h3>
      <div style="font-size: calc(var(--current-font-size) * 1.5); font-style: italic; margin: 2rem 0; padding: 2rem; background: rgba(255, 255, 255, 0.1); border-radius: 15px;">
        "${randomAffirmation}"
      </div>
      <p>Repeat this to yourself as many times as you need</p>
      <div style="margin-top: 1rem;">
        <button onclick="startSafetyAffirmation()" class="quick-option">New Affirmation</button>
        <button onclick="speakAffirmation('${randomAffirmation}')" class="quick-option">🔊 Speak It</button>
        <button onclick="showQuickGrounding()" class="quick-option">Back to Options</button>
      </div>
    </div>
  `;
  
  if (isVoiceEnabled && speechSynthesis) {
    setTimeout(() => {
      const utterance = new SpeechSynthesisUtterance(randomAffirmation);
      utterance.rate = 0.7;
      utterance.pitch = 1.1;
      speechSynthesis.speak(utterance);
    }, 500);
  }
}

window.speakAffirmation = function(text) {
  if (speechSynthesis) {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.7;
    utterance.pitch = 1.1;
    speechSynthesis.speak(utterance);
  }
};

// Games section
function showGames() {
  showSection('games-section');
}

function startTapGame() {
  const gameArea = document.getElementById('game-area');
  gameArea.classList.remove('hidden');
  gameArea.innerHTML = `
    <div class="game-score">Score: <span id="tap-score">0</span></div>
    <div class="game-timer">Time: <span id="tap-timer">30</span>s</div>
    <div style="position: relative; width: 100%; height: 250px; border: 2px solid rgba(255,255,255,0.3); border-radius: 15px;">
      <p style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); margin: 0;">
        Tap the circles as they appear!
      </p>
    </div>
    <button onclick="stopAllGames()" class="option-btn">Stop Game</button>
  `;
  
  let score = 0;
  let timeLeft = 30;
  let gameInterval;
  let circleInterval;
  
  const gameContainer = gameArea.querySelector('div[style*="position: relative"]');
  
  function createCircle() {
    const circle = document.createElement('div');
    circle.className = 'tap-circle';
    circle.style.background = `hsl(${Math.random() * 360}, 70%, 60%)`;
    circle.style.left = Math.random() * (gameContainer.offsetWidth - 80) + 'px';
    circle.style.top = Math.random() * (gameContainer.offsetHeight - 80) + 'px';
    circle.textContent = '●';
    
    circle.onclick = function() {
      score++;
      document.getElementById('tap-score').textContent = score;
      circle.remove();
    };
    
    gameContainer.appendChild(circle);
    
    setTimeout(() => {
      if (circle.parentNode) {
        circle.remove();
      }
    }, 2000);
  }
  
  gameInterval = setInterval(() => {
    timeLeft--;
    document.getElementById('tap-timer').textContent = timeLeft;
    
    if (timeLeft <= 0) {
      clearInterval(gameInterval);
      clearInterval(circleInterval);
      endTapGame(score);
    }
  }, 1000);
  
  circleInterval = setInterval(createCircle, 800);
}

function endTapGame(score) {
  const gameArea = document.getElementById('game-area');
  gameArea.innerHTML = `
    <h3>🎯 Game Over!</h3>
    <div class="game-score">Final Score: ${score}</div>
    <p>${score > 15 ? 'Excellent reflexes!' : score > 10 ? 'Good job!' : 'Great effort!'}</p>
    <button onclick="startTapGame()" class="option-btn">Play Again</button>
    <button onclick="showGames()" class="option-btn">Back to Games</button>
  `;
}

function startColorGame() {
  const colors = ['red', 'blue', 'green', 'yellow', 'purple', 'orange'];
  const gameArea = document.getElementById('game-area');
  gameArea.classList.remove('hidden');
  
  let currentColor = colors[Math.floor(Math.random() * colors.length)];
  let score = 0;
  
  gameArea.innerHTML = `
    <div class="game-score">Score: <span id="color-score">0</span></div>
    <h3>Match the Color!</h3>
    <p>Click the button that matches the color name:</p>
    <div id="color-word" style="font-size: 2rem; margin: 1rem 0; font-weight: bold;">${currentColor.toUpperCase()}</div>
    <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem; max-width: 300px;">
      ${colors.map(color => 
        `<button onclick="checkColor('${color}')" class="option-btn" style="background: ${color}; color: white;">${color}</button>`
      ).join('')}
    </div>
    <button onclick="stopAllGames()" class="option-btn">Stop Game</button>
  `;
  
  window.checkColor = function(selected) {
    if (selected === currentColor) {
      score++;
      document.getElementById('color-score').textContent = score;
      
      currentColor = colors[Math.floor(Math.random() * colors.length)];
      document.getElementById('color-word').textContent = currentColor.toUpperCase();
      
      const randomColorForText = colors[Math.floor(Math.random() * colors.length)];
      document.getElementById('color-word').style.color = randomColorForText;
      
    } else {
      gameArea.innerHTML = `
        <h3>🌈 Color Game Complete!</h3>
        <div class="game-score">Final Score: ${score}</div>
        <p>You matched ${score} colors correctly!</p>
        <button onclick="startColorGame()" class="option-btn">Play Again</button>
        <button onclick="showGames()" class="option-btn">Back to Games</button>
      `;
    }
  };
}

function startCountingGame() {
  const gameArea = document.getElementById('game-area');
  gameArea.classList.remove('hidden');
  
  let count = 0;
  let targetCount = Math.floor(Math.random() * 20) + 10;
  
  gameArea.innerHTML = `
    <h3>🔢 Count & Breathe</h3>
    <p>Count to ${targetCount} while breathing deeply</p>
    <div style="font-size: 3rem; font-weight: bold; margin: 2rem 0;">
      <span id="current-count">0</span> / ${targetCount}
    </div>
    <button onclick="incrementCount()" class="option-btn" style="font-size: 2rem; padding: 2rem;">
      Count & Breathe
    </button>
    <button onclick="stopAllGames()" class="option-btn">Stop Game</button>
  `;
  
  window.incrementCount = function() {
    count++;
    document.getElementById('current-count').textContent = count;
    
    if (isVoiceEnabled && speechSynthesis && count % 3 === 0) {
      const utterance = new SpeechSynthesisUtterance("Breathe deeply");
      utterance.rate = 0.8;
      speechSynthesis.speak(utterance);
    }
    
    if (count >= targetCount) {
      gameArea.innerHTML = `
        <h3>🔢 Counting Complete!</h3>
        <p>Well done! You've completed the counting exercise.</p>
        <p>Notice how your breathing has slowed and you feel more centered.</p>
        <button onclick="startCountingGame()" class="option-btn">Count Again</button>
        <button onclick="showGames()" class="option-btn">Back to Games</button>
      `;
    }
  };
}

function startPatternGame() {
  const gameArea = document.getElementById('game-area');
  gameArea.classList.remove('hidden');
  
  const patterns = ['🔴', '🔵', '🟢', '🟡'];
  let sequence = [];
  let playerSequence = [];
  let round = 1;
  
  function addToSequence() {
    sequence.push(patterns[Math.floor(Math.random() * patterns.length)]);
  }
  
  function showSequence() {
    gameArea.innerHTML = `
      <h3>🔄 Pattern Memory</h3>
      <p>Round ${round}: Watch and repeat the pattern</p>
      <div id="pattern-display" style="font-size: 2rem; margin: 2rem 0; min-height: 60px;"></div>
      <div id="pattern-buttons" style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 1rem; max-width: 200px; margin: 0 auto;">
        ${patterns.map(pattern => 
          `<button onclick="addToPlayerSequence('${pattern}')" class="option-btn" style="font-size: 2rem;">${pattern}</button>`
        ).join('')}
      </div>
      <button onclick="stopAllGames()" class="option-btn">Stop Game</button>
    `;
    
    const display = document.getElementById('pattern-display');
    let i = 0;
    
    const showNext = () => {
      if (i < sequence.length) {
        display.textContent = sequence[i];
        setTimeout(() => {
          display.textContent = '';
          i++;
          setTimeout(showNext, 500);
        }, 800);
      } else {
        display.innerHTML = '<p style="font-size: 1rem;">Now repeat the pattern!</p>';
      }
    };
    
    showNext();
  }
  
  window.addToPlayerSequence = function(pattern) {
    playerSequence.push(pattern);
    document.getElementById('pattern-display').textContent = playerSequence.join(' ');
    
    if (playerSequence.length === sequence.length) {
      setTimeout(() => {
        if (JSON.stringify(playerSequence) === JSON.stringify(sequence)) {
          round++;
          playerSequence = [];
          addToSequence();
          setTimeout(showSequence, 1000);
        } else {
          gameArea.innerHTML = `
            <h3>🔄 Pattern Game Complete!</h3>
            <div class="game-score">You reached round ${round}!</div>
            <p>Great job exercising your memory and focus!</p>
            <button onclick="startPatternGame()" class="option-btn">Play Again</button>
            <button onclick="showGames()" class="option-btn">Back to Games</button>
          `;
        }
      }, 1000);
    }
  };
  
  addToSequence();
  showSequence();
}

function stopAllGames() {
  const gameArea = document.getElementById('game-area');
  gameArea.classList.add('hidden');
  gameArea.innerHTML = '';
  
  delete window.checkColor;
  delete window.incrementCount;
  delete window.addToPlayerSequence;
  delete window.next54321Step;
}

// Affirmations system
function showAffirmations() {
  showSection('affirmations-section');
}

function getRandomAffirmation() {
  const randomIndex = Math.floor(Math.random() * affirmations.length);
  const affirmation = affirmations[randomIndex];
  
  const textElement = document.getElementById('affirmation-text');
  textElement.style.opacity = '0';
  
  setTimeout(() => {
    textElement.textContent = affirmation;
    textElement.style.transition = 'opacity 0.5s ease';
    textElement.style.opacity = '1';
  }, 250);
  
  setTimeout(() => {
    if (isVoiceEnabled && speechSynthesis) {
      const utterance = new SpeechSynthesisUtterance(affirmation);
      utterance.rate = 0.8;
      utterance.pitch = 1.1;
      speechSynthesis.speak(utterance);
    }
  }, 500);
}

function toggleAffirmationVoice() {
  const currentText = document.getElementById('affirmation-text').textContent;
  
  if (speechSynthesis.speaking) {
    speechSynthesis.cancel();
  } else if (currentText && currentText !== "Click above to get your daily affirmation") {
    const utterance = new SpeechSynthesisUtterance(currentText);
    utterance.rate = 0.8;
    utterance.pitch = 1.1;
    speechSynthesis.speak(utterance);
  }
}

// Nature sounds with visual representations
function showNatureSounds() {
  showSection('nature-sounds-section');
}

function playNatureSound(soundType) {
  stopAllSounds();
  
  const soundButtons = document.querySelectorAll('.sound-btn');
  soundButtons.forEach(btn => btn.classList.remove('active'));
  document.querySelector(`[data-sound="${soundType}"]`).classList.add('active');
  
  createNatureVisual(soundType);
  
  // Play real audio file
  currentAudio = audioElements[soundType];
  if (currentAudio) {
    currentAudio.currentTime = 0;
    currentAudio.play().catch(error => {
      console.log('Audio play failed:', error);
      // Fallback: show message to user
      showAudioError(soundType);
    });
  }
}

function showAudioError(soundType) {
  const visual = document.getElementById('nature-visual');
  visual.innerHTML = `
    <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; color: white;">
      <p>🔊 Loading ${natureSounds[soundType].name} sounds...</p>
      <p style="font-size: 0.9rem; opacity: 0.8;">Click anywhere to enable audio</p>
    </div>
  `;
  
  // Try to enable audio on user interaction
  document.addEventListener('click', enableAudio, { once: true });
}

function enableAudio() {
  if (currentAudio) {
    currentAudio.play().catch(error => {
      console.log('Manual audio enable failed:', error);
    });
  }
}

function createNatureVisual(type) {
  const visual = document.getElementById('nature-visual');
  visual.className = `nature-visual ${natureSounds[type].visual}`;
  visual.innerHTML = '';
  
  switch(type) {
    case 'rain':
      createRainEffect(visual);
      break;
    case 'ocean':
      createOceanEffect(visual);
      break;
    case 'forest':
      createForestEffect(visual);
      break;
    case 'birds':
      createBirdsEffect(visual);
      break;
    case 'wind':
      createWindEffect(visual);
      break;
    case 'whitenoise':
      createWhiteNoiseEffect(visual);
      break;
  }
}

function createWhiteNoiseEffect(container) {
  container.classList.add('whitenoise-visual');
  
  // Add moving particles for white noise effect
  setInterval(() => {
    const particle = document.createElement('div');
    particle.style.cssText = `
      position: absolute;
      width: ${Math.random() * 4 + 1}px;
      height: ${Math.random() * 4 + 1}px;
      background: rgba(255, 255, 255, ${Math.random() * 0.5 + 0.3});
      left: ${Math.random() * 100}%;
      top: ${Math.random() * 100}%;
      border-radius: 50%;
      animation: noiseFlicker 0.5s linear infinite;
      pointer-events: none;
    `;
    
    container.appendChild(particle);
    
    setTimeout(() => {
      if (particle.parentNode) {
        particle.remove();
      }
    }, 500);
  }, 100);
}

function createRainEffect(container) {
  setInterval(() => {
    const drop = document.createElement('div');
    drop.className = 'rain-drop';
    drop.style.left = Math.random() * 100 + '%';
    drop.style.animationDuration = (Math.random() * 0.5 + 0.5) + 's';
    container.appendChild(drop);
    
    setTimeout(() => drop.remove(), 1000);
  }, 50);
}

function createOceanEffect(container) {
  const wave = document.createElement('div');
  wave.className = 'wave';
  container.appendChild(wave);
}

function createForestEffect(container) {
  setInterval(() => {
    const leaf = document.createElement('div');
    leaf.className = 'leaf-fall';
    leaf.innerHTML = ['🍃', '🍂', '🌿'][Math.floor(Math.random() * 3)];
    leaf.style.left = Math.random() * 100 + '%';
    leaf.style.animationDuration = (Math.random() * 2 + 3) + 's';
    container.appendChild(leaf);
    
    setTimeout(() => leaf.remove(), 4000);
  }, 1000);
}

function createBirdsEffect(container) {
  setInterval(() => {
    const bird = document.createElement('div');
    bird.className = 'bird';
    bird.innerHTML = ['🐦', '🕊️', '🦅'][Math.floor(Math.random() * 3)];
    bird.style.top = Math.random() * 70 + '%';
    bird.style.animationDuration = (Math.random() * 3 + 5) + 's';
    container.appendChild(bird);
    
    setTimeout(() => bird.remove(), 8000);
  }, 3000);
}

function createWindEffect(container) {
  setInterval(() => {
    const particle = document.createElement('div');
    particle.className = 'wind-particle';
    particle.style.top = Math.random() * 100 + '%';
    particle.style.animationDuration = (Math.random() * 1 + 1.5) + 's';
    container.appendChild(particle);
    
    setTimeout(() => particle.remove(), 2000);
  }, 200);
}

function updateVolume(value) {
  const volume = value / 100;
  if (currentAudio) {
    currentAudio.volume = volume;
  }
  
  // Update volume for all preloaded audio elements
  Object.values(audioElements).forEach(audio => {
    audio.volume = volume;
  });
}

function setSoundTimer(minutes) {
  if (soundTimer) {
    clearTimeout(soundTimer);
  }
  
  if (minutes > 0) {
    soundTimer = setTimeout(() => {
      stopAllSounds();
      showNotification('🔔 Sound timer finished!');
    }, minutes * 60 * 1000);
  }
}

function stopAllSounds() {
  // Stop current audio
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
    currentAudio = null;
  }
  
  // Stop all audio elements
  Object.values(audioElements).forEach(audio => {
    audio.pause();
    audio.currentTime = 0;
  });
  
  const soundButtons = document.querySelectorAll('.sound-btn');
  soundButtons.forEach(btn => btn.classList.remove('active'));
  
  const visual = document.getElementById('nature-visual');
  visual.className = 'nature-visual';
  visual.innerHTML = '';
  
  if (soundTimer) {
    clearTimeout(soundTimer);
    soundTimer = null;
  }
}

function showNotification(message) {
  // Create a user-friendly notification
  const notification = document.createElement('div');
  notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    background: linear-gradient(135deg, #667eea, #764ba2);
    color: white;
    padding: 1rem 2rem;
    border-radius: 15px;
    font-size: 1.1rem;
    font-weight: bold;
    z-index: 1000;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
    animation: slideInRight 0.5s ease;
  `;
  notification.textContent = message;
  
  document.body.appendChild(notification);
  
  setTimeout(() => {
    notification.style.animation = 'slideOutRight 0.5s ease';
    setTimeout(() => notification.remove(), 500);
  }, 3000);
}

// Theme-specific visual effects
function createBubbles() {
  for (let i = 0; i < 10; i++) {
    setTimeout(() => {
      const bubble = document.createElement('div');
      bubble.className = 'theme-effect bubble';
      bubble.style.cssText = `
        position: fixed;
        width: ${Math.random() * 20 + 10}px;
        height: ${Math.random() * 20 + 10}px;
        background: rgba(255, 255, 255, 0.3);
        border-radius: 50%;
        left: ${Math.random() * 100}vw;
        bottom: -50px;
        animation: float-up 6s linear forwards;
        pointer-events: none;
        z-index: 1;
      `;
      
      document.body.appendChild(bubble);
      
      setTimeout(() => bubble.remove(), 6000);
    }, i * 1000);
  }
}

function createFloatingLeaves() {
  for (let i = 0; i < 8; i++) {
    setTimeout(() => {
      const leaf = document.createElement('div');
      leaf.className = 'theme-effect leaf';
      leaf.innerHTML = '🍃';
      leaf.style.cssText = `
        position: fixed;
        font-size: ${Math.random() * 20 + 15}px;
        left: ${Math.random() * 100}vw;
        top: -50px;
        animation: fall-down 8s linear forwards;
        pointer-events: none;
        z-index: 1;
      `;
      
      document.body.appendChild(leaf);
      
      setTimeout(() => leaf.remove(), 8000);
    }, i * 1500);
  }
}

function createStars() {
  for (let i = 0; i < 15; i++) {
    const star = document.createElement('div');
    star.className = 'theme-effect star';
    star.innerHTML = '✨';
    star.style.cssText = `
      position: fixed;
      font-size: ${Math.random() * 15 + 10}px;
      left: ${Math.random() * 100}vw;
      top: ${Math.random() * 100}vh;
      animation: twinkle 3s ease-in-out infinite;
      pointer-events: none;
      z-index: 1;
    `;
    
    document.body.appendChild(star);
  }
}

// User preferences management
function saveUserPreferences() {
  const preferences = {
    theme: currentTheme,
    fontSize: currentFontSize,
    voiceEnabled: isVoiceEnabled
  };
  localStorage.setItem('calmCompanionPrefs', JSON.stringify(preferences));
}

function loadUserPreferences() {
  const saved = localStorage.getItem('calmCompanionPrefs');
  if (saved) {
    try {
      const preferences = JSON.parse(saved);
      currentTheme = preferences.theme || 'nature';
      currentFontSize = preferences.fontSize || 'medium';
      isVoiceEnabled = preferences.voiceEnabled !== false;
      
      applyTheme(currentTheme);
      changeFontSize(currentFontSize);
      
      if (document.getElementById('voice-toggle')) {
        document.getElementById('voice-toggle').textContent = `🔊 Voice Guide: ${isVoiceEnabled ? 'ON' : 'OFF'}`;
      }
    } catch (e) {
      console.log('Could not load preferences');
    }
  }
}

// Enhanced accessibility
function setupAccessibility() {
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
      if (currentSection !== 'main') {
        showMainMenu();
      } else {
        stopBreathing();
        stopAllSounds();
      }
    }
    
    // Quick access keys
    const quickAccess = {
      'b': () => showBreathingOptions(),
      'g': () => startGrounding(),
      'e': () => showEmergencyTools(),
      'n': () => showNatureSounds(),
      'a': () => showAffirmations(),
      'd': () => showGames()
    };
    
    if (e.ctrlKey && quickAccess[e.key]) {
      e.preventDefault();
      quickAccess[e.key]();
    }
    
    // Theme switching with number keys
    const themeKeys = {
      '1': 'nature', '2': 'pastel', '3': 'cool', '4': 'sunset',
      '5': 'ocean', '6': 'forest', '7': 'midnight'
    };
    
    if (themeKeys[e.key]) {
      changeTheme(themeKeys[e.key]);
    }
    
    // Font size with +/- keys
    if (e.key === '+' || e.key === '=') {
      const sizes = ['small', 'medium', 'large', 'xl'];
      const currentIndex = sizes.indexOf(currentFontSize);
      if (currentIndex < sizes.length - 1) {
        changeFontSize(sizes[currentIndex + 1]);
      }
    }
    
    if (e.key === '-') {
      const sizes = ['small', 'medium', 'large', 'xl'];
      const currentIndex = sizes.indexOf(currentFontSize);
      if (currentIndex > 0) {
        changeFontSize(sizes[currentIndex - 1]);
      }
    }
  });
  
  // Add ARIA labels
  setTimeout(() => {
    const themeSelector = document.getElementById('theme-selector');
    if (themeSelector) {
      themeSelector.setAttribute('aria-label', 'Select theme');
    }
    
    const fontButtons = document.querySelectorAll('.font-btn');
    fontButtons.forEach((btn, index) => {
      const sizes = ['Small', 'Medium', 'Large', 'Extra Large'];
      btn.setAttribute('aria-label', `Set font size to ${sizes[index]}`);
    });
  }, 1000);
}

// Add CSS animations for effects
const style = document.createElement('style');
style.textContent = `
  @keyframes float-up {
    to {
      transform: translateY(-100vh);
      opacity: 0;
    }
  }
  
  @keyframes fall-down {
    to {
      transform: translateY(100vh) rotate(360deg);
      opacity: 0;
    }
  }
  
  @keyframes twinkle {
    0%, 100% { opacity: 0.3; transform: scale(1); }
    50% { opacity: 1; transform: scale(1.2); }
  }
  
  .phase-0 { filter: brightness(1); }
  .phase-1 { filter: brightness(1.2) saturate(1.1); }
  .phase-2 { filter: brightness(1.4) saturate(1.2); }
  .phase-3 { filter: brightness(1.1) saturate(1.05); }
  .phase-4 { filter: brightness(0.9); }
`;
document.head.appendChild(style);
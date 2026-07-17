/* Three.js Scene Configuration & Animations */

let scene, camera, renderer;
let planetGroup, planetSphere, planetRings, planetParticles = [], planetSphereParticles;
let giftBoxGroup, giftBoxBase, giftBoxLid;
let starField, blingParticles = null, sparkleParticles = null, shockwaveParticles = null;
let photoMeshes = [];
let isOrbiting = false;
let orbitAngle = 0;
let ringRotation = { speedMultiplier: 1.0 };
let ringBaseSpeeds = []; // Keplerian base speed for each band
let isPlanetClicked = false;
let isGiftBoxOpened = false;
let starSpeedMultiplier = 1.0;
let currentZoomedPhotoIndex = -1; // Index of the photo currently flying to center

// Interactive manual rotation controls
let isInteractiveMode = false;
let isDragging = false;
let previousMousePosition = { x: 0, y: 0 };
let targetRotation = { x: 0.15, y: 0 }; // default starting tilt
let currentRotation = { x: 0.15, y: 0 };

const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

const photoCaptions = [
  { title: "Sweet Cake", desc: "A sweet cake to start your wonderful year!" },
  { title: "Colorful Balloons", desc: "May your dreams soar as high as these balloons!" },
  { title: "Magical Gifts", desc: "Wishing you surprises that fill your heart with joy!" },
  { title: "Bright Sparklers", desc: "Keep shining bright, lighting up the lives of everyone around you!" },
  { title: "Beautiful Memories", desc: "Cherishing every single moment we spend together!" }
];

// Balanced static positions in front of the camera (Z is negative, camera is at Z = 0.4 looking at center)
const staticPhotoPositions = [
  { x: -0.52, y: 0.32, z: -0.65 },   // Top-Left
  { x: 0.52, y: 0.32, z: -0.65 },    // Top-Right
  { x: -0.46, y: -0.26, z: -0.65 },  // Bottom-Left
  { x: 0.46, y: -0.26, z: -0.65 },   // Bottom-Right
  { x: 0.0, y: -0.34, z: -0.75 }     // Center-Bottom (keeps center clear)
];

const photoPaths = [
  'assets/anh1.jpg',
  'assets/anh2.jpg',
  'assets/anh3.jpg',
  'assets/anh4.jpg',
  'assets/anh5.jpg'
];

function initThree() {
  const container = document.getElementById('webgl-canvas');
  
  // Scene
  scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0b071e, 0.035);
  
  // Camera
  camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
  camera.position.set(0, 0, 10);
  
  // Renderer
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  container.appendChild(renderer.domElement);
  
  // Lights
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.75);
  scene.add(ambientLight);
  
  const pointLight1 = new THREE.PointLight(0xff6584, 2.8, 35);
  pointLight1.position.set(5, 5, 5);
  scene.add(pointLight1);
  
  const pointLight2 = new THREE.PointLight(0x7b2cbf, 2.8, 35);
  pointLight2.position.set(-5, -5, 5);
  scene.add(pointLight2);

  const directionLight = new THREE.DirectionalLight(0xffffff, 1.5);
  directionLight.position.set(0, 10, 0);
  scene.add(directionLight);
  
  // Create Background Star Field
  createStarField();
  
  // Create the 3D Universe Planet (initially scaled to 0.001)
  createPlanet();
  
  // Create the 3D Gift Box (visible initially)
  createGiftBox();
  
  // Load Polaroid Photos in 3D
  createPhotos();
  
  // Input Listeners for Raycasting (Box & Planet)
  window.addEventListener('mousedown', onDocumentClick);
  window.addEventListener('touchstart', onDocumentClick);
  
  // Dragging event listeners for interactive manual rotation
  window.addEventListener('mousedown', (e) => {
    if (!isInteractiveMode) return;
    isDragging = true;
    previousMousePosition = { x: e.clientX, y: e.clientY };
  });

  window.addEventListener('mousemove', (e) => {
    if (!isInteractiveMode || !isDragging) return;
    const deltaX = e.clientX - previousMousePosition.x;
    const deltaY = e.clientY - previousMousePosition.y;
    
    targetRotation.y += deltaX * 0.008;
    targetRotation.x += deltaY * 0.008;
    
    // Clamp X rotation to prevent flipping upside down
    targetRotation.x = Math.max(-Math.PI / 3, Math.min(Math.PI / 3, targetRotation.x));
    
    previousMousePosition = { x: e.clientX, y: e.clientY };
  });

  window.addEventListener('mouseup', () => {
    isDragging = false;
  });

  window.addEventListener('touchstart', (e) => {
    if (!isInteractiveMode || e.touches.length === 0) return;
    isDragging = true;
    previousMousePosition = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  });

  window.addEventListener('touchmove', (e) => {
    if (!isInteractiveMode || !isDragging || e.touches.length === 0) return;
    const deltaX = e.touches[0].clientX - previousMousePosition.x;
    const deltaY = e.touches[0].clientY - previousMousePosition.y;
    
    targetRotation.y += deltaX * 0.008;
    targetRotation.x += deltaY * 0.008;
    
    targetRotation.x = Math.max(-Math.PI / 3, Math.min(Math.PI / 3, targetRotation.x));
    
    previousMousePosition = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  });

  window.addEventListener('touchend', () => {
    isDragging = false;
  });
  
  // Resize Handler
  window.addEventListener('resize', onWindowResize);
  
  // Start Loop
  animate();
}

function createStarField() {
  const starCount = 1200;
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(starCount * 3);
  
  for (let i = 0; i < starCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 40; // x
    positions[i * 3 + 1] = (Math.random() - 0.5) * 40; // y
    positions[i * 3 + 2] = (Math.random() - 0.5) * 30 - 15; // z
  }
  
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  
  const material = new THREE.PointsMaterial({
    color: 0xffffff,
    size: 0.055,
    transparent: true,
    opacity: 0.5,
    blending: THREE.AdditiveBlending
  });
  
  starField = new THREE.Points(geometry, material);
  scene.add(starField);
}

// Procedural texture drawing for glowing heart particles
function createHeartTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  
  ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.clearRect(0, 0, 64, 64);
  
  // Draw heart shape path in pure white to allow exact material tinting
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(32, 18);
  // Left curve
  ctx.bezierCurveTo(20, 6, 4, 14, 4, 30);
  // Bottom point
  ctx.bezierCurveTo(4, 46, 20, 54, 32, 60);
  // Right point from bottom
  ctx.bezierCurveTo(44, 54, 60, 46, 60, 30);
  // Right curve
  ctx.bezierCurveTo(60, 14, 44, 6, 32, 18);
  ctx.closePath();
  ctx.fill();
  
  // Glowing border outline
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.stroke();
  
  return new THREE.CanvasTexture(canvas);
}

function createPlanet() {
  planetGroup = new THREE.Group();
  scene.add(planetGroup);
  
  // Materials
  const planetMaterial = new THREE.MeshStandardMaterial({
    color: 0xdb2777, // Vibrant pink
    emissive: 0x701a75, // Rich magenta/purple glow
    emissiveIntensity: 0.95,
    transparent: true,
    opacity: 0.15, // highly transparent glowing core
    roughness: 0.35,
    metalness: 0.15
  });
  
  const ringMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xff85a1, // glowing pastel pink ring
    emissiveIntensity: 1.3,
    transparent: true,
    opacity: 0.75,
    side: THREE.DoubleSide
  });
  
  // 1. Planet Core Sphere (Highly transparent inner core)
  const sphereGeom = new THREE.SphereGeometry(1.58, 64, 64);
  planetSphere = new THREE.Mesh(sphereGeom, planetMaterial);
  planetGroup.add(planetSphere);
  
  // 2. Volumetric Particle Shell (Extremely dense: 45,000 particles!)
  const sphereParticleCount = 45000;
  const sphereParticleGeom = new THREE.BufferGeometry();
  const sphereParticlePositions = new Float32Array(sphereParticleCount * 3);
  
  for (let i = 0; i < sphereParticleCount; i++) {
    const u = Math.random();
    const v = Math.random();
    const theta = u * 2.0 * Math.PI;
    const phi = Math.acos(2.0 * v - 1.0);
    const r = 1.6; // radius
    
    sphereParticlePositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    sphereParticlePositions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    sphereParticlePositions[i * 3 + 2] = r * Math.cos(phi);
  }
  
  sphereParticleGeom.setAttribute('position', new THREE.BufferAttribute(sphereParticlePositions, 3));
  
  const sphereParticleMat = new THREE.PointsMaterial({
    color: 0xff85a1,
    size: 0.02,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending
  });
  
  planetSphereParticles = new THREE.Points(sphereParticleGeom, sphereParticleMat);
  planetGroup.add(planetSphereParticles);
  
  // 3. Planet Rings (Saturn style - thin glowing core line)
  const ringGeom = new THREE.RingGeometry(2.0, 2.15, 64);
  ringGeom.rotateX(-Math.PI / 2);
  planetRings = new THREE.Mesh(ringGeom, ringMaterial);
  planetGroup.add(planetRings);
  
  // 4. GPU-Accelerated Concentric Keplerian Particle Bands (5 Bands, total 50,000 particles!)
  const bandsCount = 5;
  const particlesPerBand = 10000;
  const heartTex = createHeartTexture();
  
  const bandLimits = [
    { min: 1.95, max: 2.8 },
    { min: 2.8, max: 3.8 },
    { min: 3.8, max: 4.9 },
    { min: 4.9, max: 6.0 },
    { min: 6.0, max: 7.2 }
  ];
  
  ringBaseSpeeds = [0.011, 0.008, 0.006, 0.0045, 0.0033];
  planetParticles = [];
  
  for (let b = 0; b < bandsCount; b++) {
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particlesPerBand * 3);
    const minR = bandLimits[b].min;
    const maxR = bandLimits[b].max;
    
    for (let i = 0; i < particlesPerBand; i++) {
      const radius = minR + Math.pow(Math.random(), 1.5) * (maxR - minR);
      const theta = Math.random() * Math.PI * 2;
      
      positions[i * 3] = Math.cos(theta) * radius;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 0.12;
      positions[i * 3 + 2] = Math.sin(theta) * radius;
    }
    
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    
    const pMaterial = new THREE.PointsMaterial({
      color: 0xff85a1, // Glowing pink/magenta matching the globe's shell particles exactly
      size: 0.055, // larger heart particles to stand out and look prominent
      map: heartTex,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    
    const points = new THREE.Points(geometry, pMaterial);
    planetGroup.add(points);
    planetParticles.push(points);
  }

  planetGroup.position.set(0, 0, 0);
  planetGroup.rotation.set(0.15, 0, -0.06);
  planetGroup.scale.set(0.001, 0.001, 0.001); // start hidden
}

function createGiftBox() {
  giftBoxGroup = new THREE.Group();
  scene.add(giftBoxGroup);
  
  const boxMaterial = new THREE.MeshStandardMaterial({
    color: 0xdb2777, // Vibrant pink base box
    roughness: 0.35,
    metalness: 0.15
  });
  
  const ribbonMaterial = new THREE.MeshStandardMaterial({
    color: 0xffd700, // Shiny gold ribbon
    roughness: 0.2,
    metalness: 0.65
  });
  
  // 1. Gift Box Base
  const baseGeom = new THREE.BoxGeometry(1.6, 1.6, 1.6);
  giftBoxBase = new THREE.Mesh(baseGeom, boxMaterial);
  giftBoxBase.position.y = -0.15;
  giftBoxGroup.add(giftBoxBase);
  
  // 2. Gift Box Lid (Slightly larger, fits on top)
  const lidGeom = new THREE.BoxGeometry(1.7, 0.45, 1.7);
  giftBoxLid = new THREE.Mesh(lidGeom, boxMaterial);
  giftBoxLid.position.y = 0.75;
  giftBoxGroup.add(giftBoxLid);
  
  // 3. Ribbon wrappings (Vertical cross ribbon)
  const ribbonVGeom = new THREE.BoxGeometry(0.3, 1.65, 1.65);
  const ribbonV = new THREE.Mesh(ribbonVGeom, ribbonMaterial);
  ribbonV.position.y = -0.15;
  giftBoxGroup.add(ribbonV);
  
  const ribbonHGeom = new THREE.BoxGeometry(1.65, 1.65, 0.3);
  const ribbonH = new THREE.Mesh(ribbonHGeom, ribbonMaterial);
  ribbonH.position.y = -0.15;
  giftBoxGroup.add(ribbonH);
  
  // 4. Bow group at the top lid center
  const bowGroup = new THREE.Group();
  bowGroup.position.set(0, 1.0, 0);
  
  const knotGeom = new THREE.SphereGeometry(0.18, 16, 16);
  const knot = new THREE.Mesh(knotGeom, ribbonMaterial);
  bowGroup.add(knot);
  
  const loopGeom = new THREE.TorusGeometry(0.24, 0.08, 8, 24);
  
  const loop1 = new THREE.Mesh(loopGeom, ribbonMaterial);
  loop1.rotation.y = Math.PI / 4;
  loop1.scale.set(1.5, 1.0, 1.0);
  bowGroup.add(loop1);
  
  const loop2 = new THREE.Mesh(loopGeom, ribbonMaterial);
  loop2.rotation.y = -Math.PI / 4;
  loop2.scale.set(1.5, 1.0, 1.0);
  bowGroup.add(loop2);
  
  giftBoxGroup.add(bowGroup);
  
  giftBoxGroup.scale.set(0.001, 0.001, 0.001);
  gsap.to(giftBoxGroup.scale, {
    x: 1.1,
    y: 1.1,
    z: 1.1,
    duration: 1.6,
    ease: "back.out(1.6)",
    delay: 0.3
  });
}

function createPhotos() {
  const loader = new THREE.TextureLoader();
  
  // Polaroid dimensions
  const photoGeom = new THREE.PlaneGeometry(1.5, 1.5);
  const cardBackGeom = new THREE.PlaneGeometry(1.7, 2.1);
  
  // Polaroid white backing to match original clean style
  const cardBackMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    side: THREE.DoubleSide
  });

  for (let i = 0; i < 5; i++) {
    const photoGroup = new THREE.Group();
    
    loader.load(photoPaths[i] + "?v=" + Date.now(), (texture) => {
      texture.minFilter = THREE.LinearFilter;
      const material = new THREE.MeshBasicMaterial({
        map: texture,
        side: THREE.DoubleSide
      });
      
      // Front Photo: Shifted up to leave border chin at the bottom
      const photoMeshFront = new THREE.Mesh(photoGeom, material);
      photoMeshFront.position.set(0, 0.18, 0.015);
      photoGroup.add(photoMeshFront);
      
      // Back Photo: Shifted up and rotated 180 degrees
      const photoMeshBack = new THREE.Mesh(photoGeom, material);
      photoMeshBack.position.set(0, 0.18, -0.015);
      photoMeshBack.rotation.y = Math.PI;
      photoGroup.add(photoMeshBack);
      
      // Polaroid White Backing
      const cardBackMesh = new THREE.Mesh(cardBackGeom, cardBackMat);
      photoGroup.add(cardBackMesh);
      
      // Soft floating back light
      const light = new THREE.PointLight(0xff6584, 0.45, 4);
      light.position.set(0, 0, -0.2);
      photoGroup.add(light);
    });
    
    photoGroup.position.set(0, 0, 0);
    photoGroup.scale.set(0.001, 0.001, 0.001); // start hidden
    
    // Store organic wobblying base rotations for 3D depth matching reference video
    photoGroup.userData = {
      baseRotX: (Math.random() - 0.5) * 0.7,
      baseRotY: (Math.random() - 0.5) * 0.7,
      baseRotZ: (Math.random() - 0.5) * 0.4
    };
    
    scene.add(photoGroup);
    photoMeshes.push(photoGroup);
  }
}

// Helper to generate a soft round glowing dot texture to prevent square particles
function createDotTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(8, 8, 0, 8, 8, 8);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 16, 16);
  return new THREE.CanvasTexture(canvas);
}

/// Dense twinkling stardust and large soft bokeh bubbles matching reference illustration
function createBlingParticles() {
  // 1. Large Bokeh Bubbles
  const bokehCount = 300;
  const bokehGeometry = new THREE.BufferGeometry();
  const bokehPositions = new Float32Array(bokehCount * 3);
  const bokehColors = new Float32Array(bokehCount * 3);
  
  for (let i = 0; i < bokehCount; i++) {
    const r = 0.15 + Math.random() * 1.35;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2.0 * Math.random() - 1.0);
    
    bokehPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    bokehPositions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    bokehPositions[i * 3 + 2] = r * Math.cos(phi);
    
    const isWhite = Math.random() > 0.8;
    const isPurple = Math.random() > 0.5;
    if (isWhite) {
      bokehColors[i * 3] = 0.9;
      bokehColors[i * 3 + 1] = 0.9;
      bokehColors[i * 3 + 2] = 1.0; // sparkling ice white
    } else if (isPurple) {
      bokehColors[i * 3] = 0.65; // R
      bokehColors[i * 3 + 1] = 0.1;  // G
      bokehColors[i * 3 + 2] = 0.85; // B (glowing purple)
    } else {
      bokehColors[i * 3] = 1.0;  // R
      bokehColors[i * 3 + 1] = 0.2;  // G
      bokehColors[i * 3 + 2] = 0.5;  // B (vibrant pink)
    }
  }
  
  bokehGeometry.setAttribute('position', new THREE.BufferAttribute(bokehPositions, 3));
  bokehGeometry.setAttribute('color', new THREE.BufferAttribute(bokehColors, 3));
  
  const dotTex = createDotTexture();
  const bokehMaterial = new THREE.PointsMaterial({
    vertexColors: true,
    size: 0.11, // large soft glowing bokeh stars
    map: dotTex,
    transparent: true,
    opacity: 0.0, // start invisible, fade in
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  
  blingParticles = new THREE.Points(bokehGeometry, bokehMaterial);
  scene.add(blingParticles);
  
  // Fade in bokeh particles to a soft, subtle opacity to prevent glare
  gsap.to(bokehMaterial, {
    opacity: 0.35,
    duration: 1.5,
    ease: "power2.out"
  });

  // 2. Tiny Sharp Sparkles
  const sparkleCount = 650;
  const sparkleGeometry = new THREE.BufferGeometry();
  const sparklePositions = new Float32Array(sparkleCount * 3);
  const sparkleColors = new Float32Array(sparkleCount * 3);
  
  for (let i = 0; i < sparkleCount; i++) {
    const r = 0.1 + Math.random() * 1.35;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2.0 * Math.random() - 1.0);
    
    sparklePositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    sparklePositions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    sparklePositions[i * 3 + 2] = r * Math.cos(phi);
    
    // Silver/ice-white color
    sparkleColors[i * 3] = 0.95;
    sparkleColors[i * 3 + 1] = 0.95;
    sparkleColors[i * 3 + 2] = 1.0;
  }
  
  sparkleGeometry.setAttribute('position', new THREE.BufferAttribute(sparklePositions, 3));
  sparkleGeometry.setAttribute('color', new THREE.BufferAttribute(sparkleColors, 3));
  
  const sparkleMaterial = new THREE.PointsMaterial({
    vertexColors: true,
    size: 0.014, // very small, sharp twinkling stars
    map: dotTex,
    transparent: true,
    opacity: 0.0, // start invisible, fade in
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  
  sparkleParticles = new THREE.Points(sparkleGeometry, sparkleMaterial);
  scene.add(sparkleParticles);
  
  // Fade in sparkle particles
  gsap.to(sparkleMaterial, {
    opacity: 0.8,
    duration: 1.5,
    ease: "power2.out"
  });
}

// Raycaster check for clicks/taps
function onDocumentClick(event) {
  let clientX, clientY;
  if (event.touches && event.touches.length > 0) {
    clientX = event.touches[0].clientX;
    clientY = event.touches[0].clientY;
  } else {
    clientX = event.clientX;
    clientY = event.clientY;
  }
  
  mouse.x = (clientX / window.innerWidth) * 2 - 1;
  mouse.y = -(clientY / window.innerHeight) * 2 + 1;
  
  raycaster.setFromCamera(mouse, camera);
  
  // 1. Raycast for Gift Box if not opened yet
  if (!isGiftBoxOpened && giftBoxBase) {
    const intersects = raycaster.intersectObjects([giftBoxBase, giftBoxLid]);
    if (intersects.length > 0) {
      openGiftBox();
    }
  }
}

function openGiftBox() {
  isGiftBoxOpened = true;
  
  // Kill any active/delayed tweens on the gift box group to prevent conflicts
  gsap.killTweensOf(giftBoxGroup);
  gsap.killTweensOf(giftBoxGroup.scale);
  gsap.killTweensOf(giftBoxLid.position);
  gsap.killTweensOf(giftBoxLid.scale);
  gsap.killTweensOf(giftBoxBase.scale);
  
  // Hide Touch Hint Overlay immediately
  const hintScreen = document.getElementById("touch-hint-screen");
  if (hintScreen) hintScreen.classList.remove("show");
  
  // 🎵 Start background music on gift box click (user interaction = audio allowed!)
  if (window.playBGM) {
    window.playBGM();
  }
  
  // Visual sound feedback
  if (window.playSynthTone) {
    window.playSynthTone(523.25, 0.1, 'sine'); // C5
    setTimeout(() => window.playSynthTone(659.25, 0.1, 'sine'), 80); // E5
    setTimeout(() => window.playSynthTone(783.99, 0.25, 'sine'), 160); // G5 success chime
  }
  
  // Create beautiful opening particle explosion from box center
  createPlanetShockwave();
  
  // Box Lid flies upwards and shrinks
  gsap.to(giftBoxLid.position, { y: 6.0, duration: 1.1, ease: "power2.out" });
  gsap.to(giftBoxLid.scale, { x: 0.001, y: 0.001, z: 0.001, duration: 0.9, ease: "power2.out" });
  
  // Box Base shrinks down
  gsap.to(giftBoxBase.scale, { x: 0.001, y: 0.001, z: 0.001, duration: 0.8, ease: "power2.in" });
  
  // Gift Box Group scales down and gets removed
  gsap.to(giftBoxGroup.scale, {
    x: 0.001,
    y: 0.001,
    z: 0.001,
    duration: 1.0,
    ease: "power2.in",
    onComplete: () => {
      scene.remove(giftBoxGroup);
      giftBoxGroup.visible = false;
    }
  });
  
  // Simultaneously, show the Universe Planet, scaling it up from the center!
  gsap.to(planetGroup.scale, {
    x: 1.8,
    y: 1.8,
    z: 1.8,
    duration: 2.2,
    ease: "back.out(1.5)",
    delay: 0.3,
    onComplete: () => {
      // Once scaled up, immediately launch the 12-second tumbling rotation sequence!
      handlePlanetClick();
    }
  });
}

function handlePlanetClick() {
  isPlanetClicked = true;
  
  createPlanetShockwave();
  
  // Flash effect on rings
  gsap.to(planetRings.material, {
    emissiveIntensity: 4.5,
    duration: 0.15,
    yoyo: true,
    repeat: 1,
    ease: "power2.out"
  });
  
  // squash and stretch animation (doubled size targets)
  gsap.timeline()
    .to(planetGroup.scale, { x: 2.5, y: 1.6, z: 2.5, duration: 0.15, ease: "power1.out" })
    .to(planetGroup.scale, { x: 1.6, y: 2.4, z: 1.6, duration: 0.25, ease: "power1.inOut" })
    .to(planetGroup.scale, { x: 1.8, y: 1.8, z: 1.8, duration: 0.3, ease: "back.out(2)" });

  // Spin the particles rapidly, slowing down over the full 12.0 seconds of the planet spin!
  gsap.to(ringRotation, {
    speedMultiplier: 9.0, // spin particles fast!
    duration: 1.5,
    ease: "power2.out",
    onComplete: () => {
      gsap.to(ringRotation, {
        speedMultiplier: 1.0, // gradually return to slow orbital speed over the rest of the 12s
        duration: 10.5,
        ease: "power2.inOut"
      });
    }
  });

  // Spin the entire planet group in 3D (pitch, roll, yaw tumbling rotation) over 12 seconds!
  // Once the 12.0s spin finishes, transition to zoom-in inside the core
  const rotTimeline = gsap.timeline({
    onComplete: () => {
      // Trigger zoom inside planet core sequence
      zoomIntoCore();
    }
  });

  // Continuous Y rotation (720 degrees spin / 2 full turns)
  rotTimeline.to(planetGroup.rotation, {
    y: planetGroup.rotation.y + Math.PI * 4,
    duration: 12.0,
    ease: "power2.inOut"
  }, 0);

  // Dynamic X-axis tilt oscillation (pitch - from top to bottom)
  rotTimeline.to(planetGroup.rotation, {
    x: 1.3, // tilt forward to show ring face-on (circle disk)
    duration: 3.5,
    ease: "power1.inOut"
  }, 0)
  .to(planetGroup.rotation, {
    x: -0.6, // tilt backward (underside)
    duration: 4.5,
    ease: "power1.inOut"
  }, 3.5)
  .to(planetGroup.rotation, {
    x: 0.15, // return to default tilt
    duration: 4.0,
    ease: "power1.inOut"
  }, 8.0);

  // Dynamic Z-axis tilt oscillation (roll - tilt left, tilt right)
  rotTimeline.to(planetGroup.rotation, {
    z: 0.7, // roll tilt to the right
    duration: 4.0,
    ease: "power1.inOut"
  }, 0)
  .to(planetGroup.rotation, {
    z: -0.8, // roll tilt to the left
    duration: 4.5,
    ease: "power1.inOut"
  }, 4.0)
  .to(planetGroup.rotation, {
    z: -0.06, // return to default roll
    duration: 3.5,
    ease: "power1.inOut"
  }, 8.5);
}

function createPlanetShockwave() {
  const pCount = 120;
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(pCount * 3);
  shockwaveSpeeds = [];
  
  for (let i = 0; i < pCount; i++) {
    positions[i * 3] = 0;
    positions[i * 3 + 1] = 0;
    positions[i * 3 + 2] = 0;
    
    const phi = Math.random() * Math.PI * 2;
    const theta = Math.random() * Math.PI;
    const speed = 0.05 + Math.random() * 0.12;
    
    shockwaveSpeeds.push({
      vx: Math.sin(theta) * Math.cos(phi) * speed,
      vy: Math.sin(theta) * Math.sin(phi) * speed,
      vz: Math.cos(theta) * speed
    });
  }
  
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    color: 0xff6584,
    size: 0.08,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending
  });
  
  shockwaveParticles = new THREE.Points(geometry, material);
  scene.add(shockwaveParticles);
  
  gsap.to(material, {
    opacity: 0,
    duration: 1.2,
    ease: "power2.out",
    onComplete: () => {
      scene.remove(shockwaveParticles);
      shockwaveParticles = null;
    }
  });
}

// 1. Zoom camera inside the planet's core
function zoomIntoCore() {
  gsap.to(camera.position, {
    x: 0,
    y: 0,
    z: 0.4, // Camera enters inside the planet's core stardust chamber
    duration: 2.2,
    ease: "power2.inOut",
    onUpdate: () => {
      camera.lookAt(0, 0, 0);
    },
    onComplete: () => {
      // 1. Create dense golden/white twinkling stardust inside the core!
      createBlingParticles();
      
      // 2. Make the photos emerge small inside the core and start wobblying/orbiting in 3D!
      triggerPhotoOrbit(() => {
        // 3. Start zooming each photo one by one
        if (window.onPlanetClicked) {
          window.onPlanetClicked(); // calls window.onPlanetClicked in app.js
        }
      });
    }
  });
}

// 2. Sand flow (not used, kept for API compatibility)
function startSandFlow() {
}

// 3. Emerge small photos inside the planet core
function triggerPhotoOrbit(onComplete) {
  isOrbiting = true;
  
  photoMeshes.forEach((mesh, index) => {
    mesh.position.set(0, 0, 0);
    mesh.scale.set(0.001, 0.001, 0.001);
    
    const pos = staticPhotoPositions[index];
    
    // Assign a beautiful organic wobblying initial rotation
    mesh.rotation.set(
      mesh.userData.baseRotX,
      mesh.userData.baseRotY,
      mesh.userData.baseRotZ
    );
    
    // Tween directly from center to its static balanced coordinate
    gsap.to(mesh.position, {
      x: pos.x,
      y: pos.y,
      z: pos.z,
      duration: 2.2,
      ease: "power2.out",
      delay: index * 0.15
    });
    
    gsap.to(mesh.scale, {
      x: 0.038, // start very small inside the core (orbit scale)
      y: 0.038,
      z: 0.038,
      duration: 1.8,
      ease: "back.out(1.4)",
      delay: index * 0.2,
      onComplete: () => {
        if (index === 4 && onComplete) {
          onComplete();
        }
      }
    });
  });
}

// 4. Auto-zoom through each photo from inside the core
function triggerPhotoZoom(onCaptionShow, onCaptionHide, onComplete) {
  let currentPhotoIndex = 0;
  
  function zoomNext() {
    if (currentPhotoIndex >= photoMeshes.length) {
      isOrbiting = false; // Stop orbiting immediately so scale overrides in animate() are disabled
      
      // Done zooming inside, move camera back to main view (exit core)
      // Fade out bling particles
      if (blingParticles) {
        gsap.to(blingParticles.material, {
          opacity: 0.0,
          duration: 1.2,
          onComplete: () => {
            scene.remove(blingParticles);
            blingParticles = null;
          }
        });
      }
      if (sparkleParticles) {
        gsap.to(sparkleParticles.material, {
          opacity: 0.0,
          duration: 1.2,
          onComplete: () => {
            scene.remove(sparkleParticles);
            sparkleParticles = null;
          }
        });
      }
      
      // Make all photos shrink to 0.001 scale so they are invisible inside the core!
      photoMeshes.forEach(mesh => {
        gsap.to(mesh.scale, {
          x: 0.001,
          y: 0.001,
          z: 0.001,
          duration: 1.5,
          ease: "power2.inOut"
        });
      });
      
      // Move camera back to (0, 0, 10)
      gsap.to(camera.position, {
        x: 0,
        y: 0,
        z: 10,
        duration: 2.2,
        ease: "power2.inOut",
        onUpdate: () => {
          camera.lookAt(0, 0, 0);
        },
        onComplete: () => {
          // Restore planet tilt
          planetGroup.rotation.set(0.15, 0, -0.06);
          isPlanetClicked = false; // reset flag
          if (onComplete) onComplete();
        }
      });
      return;
    }
    
    // Set active zoomed photo index
    currentZoomedPhotoIndex = currentPhotoIndex;
    const targetMesh = photoMeshes[currentPhotoIndex];
    
    onCaptionHide();
    
    // Photo flies from its background orbit position to the center of the camera's screen view!
    // Camera is at Z = 0.4. Flying Z = -0.6 places the photo 1.0 units away from camera.
    gsap.to(targetMesh.position, {
      x: 0,
      y: 0.05,
      z: -0.6, // further back for neat zoom
      duration: 1.8,
      ease: "power2.inOut"
    });
    
    gsap.to(targetMesh.rotation, {
      x: 0,
      y: 0,
      z: 0, // rotate flat to face camera
      duration: 1.8,
      ease: "power2.inOut"
    });
    
    // Scale up the photo mesh to a neat, clear size (0.22 scale - even smaller zoomed card)
    gsap.to(targetMesh.scale, {
      x: 0.22,
      y: 0.22,
      z: 0.22,
      duration: 1.8,
      ease: "back.out(1.3)",
      onComplete: () => {
        onCaptionShow(photoCaptions[currentPhotoIndex]);
        
        // Wait 3.8s, then return photo to orbit and go to next
        setTimeout(() => {
          onCaptionHide();
          
          // Return directly to its static position coordinates
          const pos = staticPhotoPositions[currentPhotoIndex];
          
          gsap.to(targetMesh.position, {
            x: pos.x,
            y: pos.y,
            z: pos.z,
            duration: 1.4,
            ease: "power2.inOut"
          });
          
          gsap.to(targetMesh.scale, {
            x: 0.038, // back to orbiting scale (smaller than bokeh balls)
            y: 0.038,
            z: 0.038,
            duration: 1.4,
            ease: "power2.inOut"
          });
          
          // Animate its rotation back to its wobblying organic 3D tilt
          gsap.to(targetMesh.rotation, {
            x: targetMesh.userData.baseRotX,
            y: targetMesh.userData.baseRotY,
            z: targetMesh.userData.baseRotZ,
            duration: 1.4,
            ease: "power2.inOut",
            onComplete: () => {
              currentZoomedPhotoIndex = -1; // resume normal wobblying orbit
              currentPhotoIndex++;
              zoomNext();
            }
          });
        }, 3800);
      }
    });
  }
  
  zoomNext();
}

// 5. Scale down planet and make it disappear
function triggerPhotoGather(onComplete) {
  isOrbiting = false;
  
  // Make the entire planet group shrink to 0.001 scale (disappear completely)
  gsap.to(planetGroup.scale, {
    x: 0.001,
    y: 0.001,
    z: 0.001,
    duration: 1.6,
    ease: "power2.inOut",
    onComplete: () => {
      if (onComplete) onComplete();
    }
  });
}

function animate() {
  requestAnimationFrame(animate);
  
  const time = Date.now() * 0.001;
  
  // Rotate & float Gift Box slowly if it hasn't been opened
  if (giftBoxGroup && !isGiftBoxOpened) {
    const boxTime = Date.now() * 0.0015;
    giftBoxGroup.position.y = Math.sin(boxTime) * 0.12;
    giftBoxGroup.rotation.y += 0.006;
  }
  
  // Twinkle local bling-bling particles inside the core
  if (blingParticles && blingParticles.visible) {
    blingParticles.material.opacity = 0.75 + Math.sin(time * 6.0) * 0.2;
    blingParticles.rotation.y += 0.002;
    blingParticles.rotation.x += 0.001;
  }
  
  // Rotate Planet and simulate floating bobbing motion
  if (planetGroup && planetGroup.scale.x > 0.05) {
    planetSphere.rotation.y += 0.003;
    planetRings.rotation.y += 0.001;
    
    if (planetSphereParticles) {
      planetSphereParticles.rotation.y += 0.004; // rotate sphere shell
    }
    
    if (isInteractiveMode) {
      // Smooth manual drag rotation with inertia
      currentRotation.x += (targetRotation.x - currentRotation.x) * 0.08;
      currentRotation.y += (targetRotation.y - currentRotation.y) * 0.08;
      
      planetGroup.rotation.x = currentRotation.x;
      planetGroup.rotation.y = currentRotation.y;
      
      // Gentle floating drift to make it alive
      planetGroup.position.y = Math.sin(time * 0.8) * 0.08;
      planetGroup.position.x = 0;
    } else {
      // Automated floating rotation
      planetGroup.position.y = Math.sin(time * 1.5) * 0.16;
      planetGroup.position.x = 0; // Center horizontally
      if (!isPlanetClicked) {
        planetGroup.rotation.x = 0.15 + Math.sin(time * 0.8) * 0.01;
        planetGroup.rotation.y += 0.002; // slow auto-rotation
      }
    }
  }
  
  // Animate Shockwave Expansion Particles
  if (shockwaveParticles) {
    const posAttr = shockwaveParticles.geometry.attributes.position;
    const positions = posAttr.array;
    for (let i = 0; i < posAttr.count; i++) {
      const speed = shockwaveSpeeds[i];
      positions[i * 3] += speed.vx;
      positions[i * 3 + 1] += speed.vy;
      positions[i * 3 + 2] += speed.vz;
    }
    posAttr.needsUpdate = true;
  }
  
  // Rotate the 5 concentric Keplerian particle bands (GPU-accelerated, 0% CPU overhead)
  if (planetParticles && planetParticles.length > 0) {
    const mult = ringRotation.speedMultiplier;
    for (let b = 0; b < planetParticles.length; b++) {
      planetParticles[b].rotation.y += ringBaseSpeeds[b] * mult;
    }
  }
  
  // Drift Background Star Field slowly
  if (starField) {
    const posAttr = starField.geometry.attributes.position;
    const positions = posAttr.array;
    for (let i = 0; i < posAttr.count; i++) {
      positions[i * 3 + 2] += 0.03 * starSpeedMultiplier;
      positions[i * 3 + 1] -= 0.005;
      
      if (positions[i * 3 + 2] > 10) {
        positions[i * 3 + 2] = -20;
        positions[i * 3] = (Math.random() - 0.5) * 40;
        positions[i * 3 + 1] = (Math.random() - 0.5) * 40;
      }
    }
    posAttr.needsUpdate = true;
  }
  
  // Handle Balanced Static Floating Photos (stationary wobblying in space)
  if (isOrbiting) {
    photoMeshes.forEach((mesh, index) => {
      // If this photo is currently zoomed, do not update its position in the loop!
      if (index === currentZoomedPhotoIndex) return;
      
      const pos = staticPhotoPositions[index];
      // Slow organic drift and sway back and forth in space
      mesh.position.x = pos.x + Math.sin(time * 0.35 + index) * 0.12;
      mesh.position.y = pos.y + Math.cos(time * 0.45 + index) * 0.08;
      mesh.position.z = pos.z + Math.sin(time * 0.25 + index) * 0.05;
      
      // Organic tilt oscillation wobblying in place
      mesh.rotation.x = mesh.userData.baseRotX + Math.sin(time * 1.0 + index) * 0.15;
      mesh.rotation.y = mesh.userData.baseRotY + Math.cos(time * 1.0 + index) * 0.15;
      mesh.rotation.z = mesh.userData.baseRotZ + Math.sin(time * 0.5 + index) * 0.1;
      mesh.scale.set(0.038, 0.038, 0.038);
    });
  }
  
  // Subtle cinematic camera drift
  if ((isOrbiting || !isPlanetClicked) && currentZoomedPhotoIndex === -1) {
    const driftTime = Date.now() * 0.0004;
    camera.position.x = 0;
    camera.position.y = Math.cos(driftTime * 0.8) * 0.25;
    // Look at center unless zooming inside core
    if (camera.position.z > 1.0) {
      camera.lookAt(0, 0, 0);
    }
  } else if (currentZoomedPhotoIndex !== -1) {
    // Lock camera perfectly to keep zoomed photos aligned precisely in the middle!
    camera.position.set(0, 0, 0.4);
    camera.lookAt(0, 0.05, -0.6); // target mesh center
  }
  
  renderer.render(scene, camera);
}

function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

window.enablePlanetInteractiveMode = function() {
  isInteractiveMode = true;
  isPlanetClicked = false;
  
  // Reset camera to default view
  gsap.to(camera.position, {
    x: 0,
    y: 0,
    z: 10,
    duration: 1.8,
    ease: "power2.out"
  });
  
  // Scale the planet back up to full size (1.8)
  planetGroup.visible = true;
  gsap.to(planetGroup.scale, {
    x: 1.8,
    y: 1.8,
    z: 1.8,
    duration: 2.0,
    ease: "back.out(1.5)"
  });
  
  // Reset rotations to current planetGroup rotations
  targetRotation.x = planetGroup.rotation.x;
  targetRotation.y = planetGroup.rotation.y;
  currentRotation.x = planetGroup.rotation.x;
  currentRotation.y = planetGroup.rotation.y;
};

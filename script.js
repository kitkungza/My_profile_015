/* ==========================================================================
   PONGSATORN • 3D Cinematic Portfolio Interactive Scripts
   Features:
   - Part 1: Three.js 3D Ambient Particles & Mouse Depth Parallax
   - Part 2: Viral AI Swarm Agents Simulation Engine (TikTok Replication)
   - Part 3: Progressive Assembly Choreography (Build-on-Load & Build-on-Scroll)
   - Part 4: Web Audio Synthesizer, Sparkles, and Greeting Typewriter
   ========================================================================== */

// Force page to always start at the very top (Hero Section) on reload/refresh
if ('scrollRestoration' in history) {
  history.scrollRestoration = 'manual';
}

// Reset scroll to top instantly
window.scrollTo({ top: 0, left: 0, behavior: 'instant' });

// Clear hash on reload so user starts fresh at the hero section
if (window.location.hash) {
  history.replaceState(null, document.title, window.location.pathname + window.location.search);
}

window.addEventListener('beforeunload', () => {
  window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
});

// Global 3D State
let threeScene, threeCamera, threeRenderer, particleSystem;
let targetMouseX = 0, targetMouseY = 0;
let currentMouseX = 0, currentMouseY = 0;

/* ==========================================================================
   Part 1: Three.js 3D Background Lighting & Particles Constellation
   ========================================================================== */
function initThreeBackground() {
  const canvas = document.getElementById('bg-canvas');
  if (!canvas || typeof THREE === 'undefined') {
    console.warn('Three.js or #bg-canvas not available. Falling back gracefully.');
    return;
  }

  // Check WebGL availability
  try {
    threeRenderer = new THREE.WebGLRenderer({
      canvas: canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance'
    });
  } catch (e) {
    console.warn('WebGL not supported. Canvas 3D disabled.', e);
    return;
  }

  threeRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  threeRenderer.setSize(window.innerWidth, window.innerHeight);

  // Scene & Camera
  threeScene = new THREE.Scene();
  threeCamera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
  threeCamera.position.z = 50;

  // Particle System (700 Floating Star-Dust & Crimson Particles)
  const particleCount = 700;
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(particleCount * 3);
  const colors = new Float32Array(particleCount * 3);
  const scales = new Float32Array(particleCount);

  const crimsonColor = new THREE.Color(0xe11d48);
  const brightRedColor = new THREE.Color(0xff4d6d);
  const starWhiteColor = new THREE.Color(0xf8fafc);
  const softBlueColor = new THREE.Color(0x38bdf8);

  for (let i = 0; i < particleCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 120;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 80;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 70;

    const roll = Math.random();
    let chosenColor;
    if (roll < 0.45) chosenColor = crimsonColor;
    else if (roll < 0.65) chosenColor = brightRedColor;
    else if (roll < 0.90) chosenColor = starWhiteColor;
    else chosenColor = softBlueColor;

    colors[i * 3] = chosenColor.r;
    colors[i * 3 + 1] = chosenColor.g;
    colors[i * 3 + 2] = chosenColor.b;

    scales[i] = Math.random() * 2.5 + 1;
  }

  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  // Custom Particle Material with smooth circular point texture
  const canvasParticle = document.createElement('canvas');
  canvasParticle.width = 16;
  canvasParticle.height = 16;
  const ctx = canvasParticle.getContext('2d');
  const gradient = ctx.createRadialGradient(8, 8, 0, 8, 8, 8);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.4, 'rgba(255,255,255,0.7)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 16, 16);

  const particleTexture = new THREE.CanvasTexture(canvasParticle);

  const material = new THREE.PointsMaterial({
    size: 2.2,
    map: particleTexture,
    vertexColors: true,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });

  particleSystem = new THREE.Points(geometry, material);
  threeScene.add(particleSystem);

  // Dynamic Lighting
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
  threeScene.add(ambientLight);

  const pointLightRed = new THREE.PointLight(0xe11d48, 2.5, 90);
  pointLightRed.position.set(0, 0, 20);
  threeScene.add(pointLightRed);

  // Resize handler
  window.addEventListener('resize', onWindowResize, { passive: true });

  // Animation Loop
  let clock = new THREE.Clock();

  function animate() {
    requestAnimationFrame(animate);

    const elapsedTime = clock.getElapsedTime();

    if (particleSystem) {
      particleSystem.rotation.y = elapsedTime * 0.04;
      particleSystem.rotation.x = Math.sin(elapsedTime * 0.03) * 0.05;
    }

    currentMouseX += (targetMouseX - currentMouseX) * 0.05;
    currentMouseY += (targetMouseY - currentMouseY) * 0.05;

    threeCamera.position.x = currentMouseX * 6;
    threeCamera.position.y = -currentMouseY * 4;
    threeCamera.lookAt(threeScene.position);

    pointLightRed.position.x = currentMouseX * 30;
    pointLightRed.position.y = -currentMouseY * 20;

    threeRenderer.render(threeScene, threeCamera);
  }

  animate();
}

function onWindowResize() {
  if (!threeCamera || !threeRenderer) return;
  threeCamera.aspect = window.innerWidth / window.innerHeight;
  threeCamera.updateProjectionMatrix();
  threeRenderer.setSize(window.innerWidth, window.innerHeight);
}

/* ==========================================================================
   2.5D Depth Parallax Engine (Mouse & Device Orientation)
   ========================================================================== */
function initParallax() {
  const bgText = document.querySelector('.hero-3d-text');
  const portraitWrap = document.querySelector('.hero-portrait-wrap');

  window.addEventListener('mousemove', (e) => {
    targetMouseX = (e.clientX / window.innerWidth) * 2 - 1;
    targetMouseY = (e.clientY / window.innerHeight) * 2 - 1;

    if (bgText) {
      const moveX = targetMouseX * -22;
      const moveY = targetMouseY * -14;
      const rotY = targetMouseX * -4;
      const rotX = targetMouseY * 4;
      bgText.style.transform = `translate(calc(-50% + ${moveX}px), calc(-50% + ${moveY}px)) rotateY(${rotY}deg) rotateX(${rotX}deg)`;
    }

    if (portraitWrap) {
      const moveX = targetMouseX * 16;
      const moveY = targetMouseY * 10;
      const rotY = targetMouseX * 3;
      portraitWrap.style.transform = `translateX(calc(-50% + ${moveX}px)) translateY(${moveY}px) scale(1.02) rotateY(${rotY}deg)`;
    }
  }, { passive: true });

  if (window.DeviceOrientationEvent && window.innerWidth <= 768) {
    window.addEventListener('deviceorientation', (e) => {
      if (e.gamma !== null && e.beta !== null) {
        targetMouseX = Math.min(Math.max(e.gamma / 30, -1), 1);
        targetMouseY = Math.min(Math.max((e.beta - 45) / 30, -1), 1);

        if (bgText) {
          const moveX = targetMouseX * -12;
          const moveY = targetMouseY * -8;
          bgText.style.transform = `translate(calc(-50% + ${moveX}px), calc(-50% + ${moveY}px))`;
        }

        if (portraitWrap) {
          const moveX = targetMouseX * 10;
          const moveY = targetMouseY * 6;
          portraitWrap.style.transform = `translateX(calc(-50% + ${moveX}px)) translateY(${moveY}px)`;
        }
      }
    }, { passive: true });
  }
}

/* ==========================================================================
   Part 2: Viral AI Swarm Agents Simulation Engine (TikTok Replication)
   ========================================================================== */
let swarmActive = true;
let swarmSpeed = 1; // 1x, 2x, 3x
let isTouring = false;
let currentLayerCount = 0;
const totalLayers = 364;

// 18 Distinct Agent Personas
const agentProfiles = [
  { name: 'Dev-Kitt (Lead)', color: '#e11d48' },
  { name: 'Agent-UI', color: '#38bdf8' },
  { name: 'Agent-VFX', color: '#a855f7' },
  { name: 'System-Bot', color: '#4ade80' },
  { name: 'Agent-Layout', color: '#f59e0b' },
  { name: 'Agent-Motion', color: '#ec4899' },
  { name: 'Agent-3D', color: '#06b6d4' },
  { name: 'Agent-Typography', color: '#8b5cf6' },
  { name: 'Agent-Color', color: '#ef4444' },
  { name: 'Agent-Sensors', color: '#10b981' },
  { name: 'Agent-Firmware', color: '#6366f1' },
  { name: 'Agent-Network', color: '#14b8a6' },
  { name: 'Agent-Database', color: '#eab308' },
  { name: 'Agent-Security', color: '#f97316' },
  { name: 'Agent-Audio', color: '#d946ef' },
  { name: 'Agent-Testing', color: '#84cc16' },
  { name: 'Agent-Optimizer', color: '#0ea5e9' },
  { name: 'Agent-Deploy', color: '#f43f5e' }
];

let activeAgentInstances = [];

function createAgentCursor(agent, index) {
  const cursorWrap = document.createElement('div');
  cursorWrap.className = 'swarm-agent-cursor';
  cursorWrap.id = `agent-cursor-${index}`;

  cursorWrap.innerHTML = `
    <svg class="swarm-cursor-svg" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M5.65376 12.3673H5.46026L5.31717 12.4976L0.500002 16.8829L0.500002 1.19841L11.7841 12.3673H5.65376Z" 
            fill="${agent.color}" stroke="#ffffff" stroke-width="1.2"/>
    </svg>
    <div class="swarm-agent-badge" style="background-color: ${agent.color};">
      ${agent.name}
    </div>
  `;

  return cursorWrap;
}

function triggerSelectionBox(x, y, w, h) {
  if (!swarmActive) return;
  const container = document.getElementById('swarm-cursor-layer');
  if (!container) return;

  const box = document.createElement('div');
  box.className = 'swarm-box-indicator';
  box.style.left = `${x}px`;
  box.style.top = `${y}px`;
  box.style.width = `${w}px`;
  box.style.height = `${h}px`;
  container.appendChild(box);

  setTimeout(() => {
    box.remove();
  }, 1400 / swarmSpeed);
}

// Role Actions for Contextual Working Inspection Badges
const agentRoleActions = {
  'Dev-Kitt (Lead)': 'Lead Review',
  'Agent-UI': 'Styling CSS',
  'Agent-VFX': 'Particles FX',
  'System-Bot': 'Syncing State',
  'Agent-Layout': 'Aligning Grid',
  'Agent-Motion': 'Easing Curve',
  'Agent-3D': 'WebGL Shading',
  'Agent-Typography': 'Font Kerning',
  'Agent-Color': 'Palette Glow',
  'Agent-Sensors': 'IoT Telemetry',
  'Agent-Firmware': 'ESP32 Logic',
  'Agent-Network': 'API Latency',
  'Agent-Database': 'Schema Index',
  'Agent-Security': 'Auth Shield',
  'Agent-Audio': 'Chime Synth',
  'Agent-Testing': 'DOM Verified',
  'Agent-Optimizer': '60 FPS Lock',
  'Agent-Deploy': 'Vercel Hook'
};

function assignAgentNextTarget(inst) {
  // Find visible interactive elements
  const allTargets = Array.from(document.querySelectorAll(
    '.hero-title, .hero-subtitle, .stat-card, .btn, .skill-category-card, .project-card, .brand-logo, .nav-link, .profile-details-card, .motto-box, .btn-project-visit, .location-tag'
  )).filter(el => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && r.top < window.innerHeight + 120 && r.bottom > -80;
  });

  // Check occupied targets by other agents to prevent clumping
  const occupied = new Set(activeAgentInstances.map(a => a !== inst && a.targetEl).filter(Boolean));
  const available = allTargets.filter(t => !occupied.has(t));
  const target = available.length > 0
    ? available[Math.floor(Math.random() * available.length)]
    : (allTargets.length > 0 ? allTargets[Math.floor(Math.random() * allTargets.length)] : null);

  if (target) {
    const r = target.getBoundingClientRect();
    inst.targetEl = target;
    // Aim smoothly inside the target's bounding box
    inst.targetX = r.left + Math.random() * (r.width * 0.7) + (r.width * 0.15);
    inst.targetY = r.top + Math.random() * (r.height * 0.5) + (r.height * 0.25);
  } else {
    // If no targets visible, cruise smoothly across viewport
    inst.targetEl = null;
    inst.targetX = Math.random() * (window.innerWidth - 160) + 80;
    inst.targetY = Math.random() * (window.innerHeight - 160) + 80;
  }

  inst.state = 'TRAVELING';
  inst.workTimer = 0;
  inst.workPhase = Math.random() * 10;
}

function initSwarmSimulation() {
  const container = document.getElementById('swarm-cursor-layer');
  const agentCountEl = document.querySelector('.dock-agent-count');

  if (!container) return;

  container.innerHTML = '';
  activeAgentInstances = [];

  // Responsive agent count: keep screen uncluttered and organized
  let maxAgents = 18;
  if (window.innerWidth < 480) {
    maxAgents = 6;
  } else if (window.innerWidth <= 1024) {
    maxAgents = 10;
  }

  const profilesToUse = agentProfiles.slice(0, maxAgents);
  if (agentCountEl && !document.querySelector('.dock-status-dot.completed')) {
    agentCountEl.textContent = `${profilesToUse.length} agents active`;
  }

  profilesToUse.forEach((agent, i) => {
    const el = createAgentCursor(agent, i);
    container.appendChild(el);

    const startX = Math.random() * (window.innerWidth - 120) + 60;
    const startY = Math.random() * (window.innerHeight - 120) + 60;
    el.style.transform = `translate(${startX.toFixed(1)}px, ${startY.toFixed(1)}px)`;

    const inst = {
      el: el,
      agent: agent,
      x: startX,
      y: startY,
      vx: (Math.random() - 0.5) * 1.5,
      vy: (Math.random() - 0.5) * 1.5,
      targetX: startX,
      targetY: startY,
      targetEl: null,
      state: 'TRAVELING',
      workTimer: 0,
      workPhase: Math.random() * 10,
      speedMultiplier: 0.9 + Math.random() * 0.25,
      roleAction: agentRoleActions[agent.name] || 'Active'
    };

    assignAgentNextTarget(inst);
    activeAgentInstances.push(inst);
  });

  function stepSwarm() {
    if (!swarmActive) return;

    activeAgentInstances.forEach((inst) => {
      // 1. STATE MACHINE: TRAVELING vs WORKING
      if (inst.state === 'TRAVELING') {
        const dx = inst.targetX - inst.x;
        const dy = inst.targetY - inst.y;
        const dist = Math.hypot(dx, dy);

        // Smooth cruise speed with graceful deceleration on arrival
        const cruiseSpeed = 4.2 * inst.speedMultiplier * swarmSpeed;
        const desiredSpeed = dist < 75 ? (dist / 75) * cruiseSpeed : cruiseSpeed;

        const desiredVx = (dx / (dist || 1)) * desiredSpeed;
        const desiredVy = (dy / (dist || 1)) * desiredSpeed;

        // Smooth steering interpolation (buttery inertia curve)
        inst.vx += (desiredVx - inst.vx) * 0.085;
        inst.vy += (desiredVy - inst.vy) * 0.085;

        // Check if arrived at target element
        if (dist < 18) {
          inst.state = 'WORKING';
          inst.workTimer = Math.floor(Math.random() * 80 + 90) / swarmSpeed; // 1.5 - 3s focused work
          inst.workPhase = 0;

          // Update badge to focused work role
          const badge = inst.el.querySelector('.swarm-agent-badge');
          if (badge) {
            badge.textContent = `${inst.agent.name} (${inst.roleAction})`;
          }

          // Subtle selective inspection box (at most 25% chance)
          if (inst.targetEl && Math.random() < 0.25) {
            const r = inst.targetEl.getBoundingClientRect();
            triggerSelectionBox(r.left, r.top, r.width, r.height);
          }
        }
      } else if (inst.state === 'WORKING') {
        // Organic micro-motion while inspecting element
        inst.workPhase += 0.04;
        const microX = inst.targetX + Math.sin(inst.workPhase) * 8;
        const microY = inst.targetY + Math.cos(inst.workPhase * 0.75) * 5;

        inst.vx += (microX - inst.x) * 0.06;
        inst.vy += (microY - inst.y) * 0.06;
        inst.vx *= 0.82;
        inst.vy *= 0.82;

        inst.workTimer--;
        if (inst.workTimer <= 0) {
          // Restore clean original badge
          const badge = inst.el.querySelector('.swarm-agent-badge');
          if (badge) {
            badge.textContent = inst.agent.name;
          }
          assignAgentNextTarget(inst);
        }
      }

      // 2. FLOCKING SEPARATION (Anti-Clumping / Anti-Collision)
      activeAgentInstances.forEach((other) => {
        if (other === inst) return;
        const sepDx = inst.x - other.x;
        const sepDy = inst.y - other.y;
        const sepDist = Math.hypot(sepDx, sepDy);
        const minSpace = 68; // Space to keep badges readable
        if (sepDist > 0 && sepDist < minSpace) {
          const repel = ((minSpace - sepDist) / minSpace) * 0.32;
          inst.vx += (sepDx / sepDist) * repel;
          inst.vy += (sepDy / sepDist) * repel;
        }
      });

      // 3. APPLY POSITION & NATURAL TILT ANGLE
      inst.x += inst.vx;
      inst.y += inst.vy;

      // Banking angle: tilt gently into the direction of flight (-10deg to +10deg)
      const tilt = Math.max(-10, Math.min(10, inst.vx * 1.6));
      inst.el.style.transform = `translate(${inst.x.toFixed(1)}px, ${inst.y.toFixed(1)}px) rotate(${tilt.toFixed(1)}deg)`;
    });

    requestAnimationFrame(stepSwarm);
  }

  requestAnimationFrame(stepSwarm);
  initSwarmControls();
}

let swarmControlsInitialized = false;

function initSwarmControls() {
  if (swarmControlsInitialized) return;
  swarmControlsInitialized = true;

  const toggleBtn = document.getElementById('swarmToggleBtn');
  const tourBtn = document.getElementById('swarmTourBtn');
  const speedBtn = document.getElementById('swarmSpeedBtn');
  const replayBtn = document.getElementById('swarmReplayBtn');

  if (toggleBtn) toggleBtn.addEventListener('click', toggleSwarm);

  if (speedBtn) {
    speedBtn.addEventListener('click', () => {
      if (swarmSpeed === 1) swarmSpeed = 2;
      else if (swarmSpeed === 2) swarmSpeed = 3;
      else swarmSpeed = 1;
      speedBtn.textContent = `${swarmSpeed}x`;
    });
  }

  if (tourBtn) {
    tourBtn.addEventListener('click', () => {
      isTouring = !isTouring;
      tourBtn.classList.toggle('active', isTouring);
      if (isTouring) startTourScroll();
    });
  }

  if (replayBtn) {
    replayBtn.addEventListener('click', replayAssembly);
  }

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' || (e.altKey && e.shiftKey && (e.key === 'S' || e.key === 's'))) {
      toggleSwarm();
    }
  });
}

function toggleSwarm() {
  swarmActive = !swarmActive;
  const toggleBtn = document.getElementById('swarmToggleBtn');
  const cursorLayer = document.getElementById('swarm-cursor-layer');

  if (toggleBtn) {
    toggleBtn.textContent = swarmActive ? 'Esc to Pause' : 'Play Agents ▶';
    toggleBtn.classList.toggle('btn-pause', swarmActive);
  }

  if (cursorLayer) {
    cursorLayer.style.display = swarmActive ? 'block' : 'none';
  }

  if (swarmActive) {
    initSwarmSimulation();
  }
}

function startTourScroll() {
  if (!isTouring) return;
  const sections = ['#hero', '#about', '#skills', '#projects', '#hero'];
  let currentIdx = 0;

  const tourInterval = setInterval(() => {
    if (!isTouring) {
      clearInterval(tourInterval);
      return;
    }
    currentIdx = (currentIdx + 1) % sections.length;
    const target = document.querySelector(sections[currentIdx]);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  }, 4500);
}

/* ==========================================================================
   Part 3: Progressive Assembly Choreography (Realistic Drag & Drop Builder)
   ========================================================================== */
let warpOutTimer = null;

function triggerSnapEffect(x, y, w, h) {
  const container = document.getElementById('swarm-cursor-layer');
  if (!container) return;

  const ripple = document.createElement('div');
  ripple.className = 'swarm-snap-ripple';
  ripple.style.left = `${x}px`;
  ripple.style.top = `${y}px`;
  ripple.style.width = `${w}px`;
  ripple.style.height = `${h}px`;
  container.appendChild(ripple);

  if (typeof createSparkleBurst === 'function') {
    createSparkleBurst(x + w / 2, y + h / 2, 8);
  }

  setTimeout(() => ripple.remove(), 550);
}

function checkBuildCompletion() {
  const pending = document.querySelectorAll('.swarm-pending-build');
  const building = document.querySelectorAll('.swarm-building');
  const layerCountEl = document.getElementById('swarm-layer-count');
  const statusDot = document.querySelector('.dock-status-dot');
  const replayBtn = document.getElementById('swarmReplayBtn');
  const toggleBtn = document.getElementById('swarmToggleBtn');
  const agentCountEl = document.querySelector('.dock-agent-count');

  if (pending.length === 0 && building.length === 0) {
    if (layerCountEl) {
      layerCountEl.textContent = `${totalLayers} / ${totalLayers} layers`;
    }
    if (statusDot) {
      statusDot.classList.add('completed');
    }
    if (agentCountEl) {
      agentCountEl.textContent = 'All layers compiled';
    }
    if (replayBtn) {
      replayBtn.style.display = 'inline-flex';
    }
    if (toggleBtn) {
      toggleBtn.style.display = 'none';
    }

    // Agents gracefully disappear after finishing building the website
    clearTimeout(warpOutTimer);
    warpOutTimer = setTimeout(() => {
      disperseSwarmAgents();
    }, 1200);
  }
}

function disperseSwarmAgents() {
  if (activeAgentInstances.length === 0) return;

  activeAgentInstances.forEach((inst, idx) => {
    setTimeout(() => {
      if (inst.el) {
        inst.el.classList.add('agent-warp-out');
      }
    }, idx * 25);
  });

  setTimeout(() => {
    const container = document.getElementById('swarm-cursor-layer');
    if (container) container.innerHTML = '';
    activeAgentInstances = [];
    swarmActive = false;
  }, 900);
}

function ensureAgentsActive() {
  if (!swarmActive || activeAgentInstances.length === 0) {
    swarmActive = true;
    const statusDot = document.querySelector('.dock-status-dot');
    if (statusDot) statusDot.classList.remove('completed');
    const agentCountEl = document.querySelector('.dock-agent-count');
    if (agentCountEl) agentCountEl.textContent = '18 agents active';
    initSwarmSimulation();
  }
}

function assembleElement(el) {
  if (!el || el.classList.contains('swarm-built')) return;

  ensureAgentsActive();

  el.classList.remove('swarm-pending-build');
  el.classList.add('swarm-building');

  const rect = el.getBoundingClientRect();
  const componentName = el.dataset.buildName || 'Component';
  const layerContainer = document.getElementById('swarm-cursor-layer');
  const layerCountEl = document.getElementById('swarm-layer-count');

  if (rect.width <= 0 || rect.height <= 0) {
    el.classList.remove('swarm-building');
    el.classList.add('swarm-built');
    checkBuildCompletion();
    return;
  }

  // 1. Pick a primary builder agent
  let builder = null;
  if (activeAgentInstances.length > 0) {
    builder = activeAgentInstances[Math.floor(Math.random() * activeAgentInstances.length)];
  }

  const startX = builder ? builder.x : (rect.left + (Math.random() > 0.5 ? 120 : -120));
  const startY = builder ? builder.y : (rect.top - 60);

  // 2. Blueprint Ghost
  const ghost = document.createElement('div');
  ghost.className = 'swarm-drag-ghost';
  ghost.style.left = `${startX}px`;
  ghost.style.top = `${startY}px`;
  ghost.style.width = `${rect.width}px`;
  ghost.style.height = `${rect.height}px`;
  ghost.innerHTML = `<div class="swarm-ghost-pill">◫ &lt;${componentName}&gt; ${Math.round(rect.width)}×${Math.round(rect.height)}</div>`;

  // 3. Smart crosshair alignment guides
  const guideX = document.createElement('div');
  guideX.className = 'swarm-smart-guide-x';
  guideX.style.top = `${rect.top + rect.height / 2}px`;

  const guideY = document.createElement('div');
  guideY.className = 'swarm-smart-guide-y';
  guideY.style.left = `${rect.left + rect.width / 2}px`;

  if (layerContainer) {
    layerContainer.appendChild(ghost);
    layerContainer.appendChild(guideX);
    layerContainer.appendChild(guideY);
  }

  // Direct builder agent
  if (builder) {
    builder.targetX = rect.left + rect.width * 0.25;
    builder.targetY = rect.top + 12;
    builder.actionCooldown = 80;
    const badge = builder.el.querySelector('.swarm-agent-badge');
    if (badge) badge.textContent = `${builder.agent.name} (Dragging ⤓)`;
  }

  // Helper agent for smart alignment
  if (activeAgentInstances.length > 1) {
    const helper = activeAgentInstances.find(a => a !== builder);
    if (helper) {
      helper.targetX = rect.right - 20;
      helper.targetY = rect.bottom - 10;
      helper.actionCooldown = 60;
      const hBadge = helper.el.querySelector('.swarm-agent-badge');
      if (hBadge) hBadge.textContent = `${helper.agent.name} (Aligning)`;
    }
  }

  // Animate ghost to target position
  requestAnimationFrame(() => {
    ghost.style.transform = `translate(${rect.left - startX}px, ${rect.top - startY}px)`;
  });

  const dragDuration = 280 / swarmSpeed;
  setTimeout(() => {
    triggerSnapEffect(rect.left, rect.top, rect.width, rect.height);
    playChimeSound(600 + Math.random() * 220, 0.16);

    ghost.remove();
    guideX.remove();
    guideY.remove();

    el.classList.remove('swarm-building');
    el.classList.add('swarm-built');

    if (builder) {
      const badge = builder.el.querySelector('.swarm-agent-badge');
      if (badge) {
        badge.textContent = `${builder.agent.name} (✓ Placed)`;
        setTimeout(() => {
          if (badge) badge.textContent = builder.agent.name;
        }, 400);
      }
    }

    currentLayerCount = Math.min(totalLayers, currentLayerCount + 33);
    if (layerCountEl) {
      layerCountEl.textContent = `${currentLayerCount} / ${totalLayers} layers`;
    }

    checkBuildCompletion();
  }, dragDuration);
}

function replayAssembly() {
  clearTimeout(warpOutTimer);
  const elements = document.querySelectorAll('[data-build-group]');
  elements.forEach(el => {
    el.classList.remove('swarm-built', 'swarm-building');
    el.classList.add('swarm-pending-build');
  });

  const replayBtn = document.getElementById('swarmReplayBtn');
  const toggleBtn = document.getElementById('swarmToggleBtn');
  const statusDot = document.querySelector('.dock-status-dot');
  if (replayBtn) replayBtn.style.display = 'none';
  if (toggleBtn) toggleBtn.style.display = 'inline-block';
  if (statusDot) statusDot.classList.remove('completed');

  ensureAgentsActive();
  setupProgressiveBuild();
}

function setupProgressiveBuild() {
  const elementsToBuild = [
    // 1. Hero group (Assembles on initial load sequentially)
    { sel: '.hero-3d-text', group: 'hero', name: 'Typography: 3D PORTFOLIO', delay: 120 },
    { sel: '.hero-portrait-wrap', group: 'hero', name: 'Avatar: 2.5D Studio Halo', delay: 420 },
    { sel: '.hero-intro-text', group: 'hero', name: 'Bio: Developer Intro', delay: 780 },
    { sel: '.hero-cta-group', group: 'hero', name: 'Actions: CTA & Location', delay: 1100 },
    { sel: '.stats-grid', group: 'hero', name: 'Stats: Metrics Grid', delay: 1400 },
    { sel: '.hero-downloads', group: 'hero', name: 'Download: CV Resume', delay: 1650 },
    // 2. About section group (Assembles on scroll)
    { sel: '.profile-details-card', group: 'about', name: 'Card: Profile Info', delay: 80 },
    { sel: '.motto-greeting-card', group: 'about', name: 'Card: Motto & Greeting', delay: 280 },
    // 3. Skills section group (Assembles on scroll)
    { sel: '.skill-category-card:nth-child(1)', group: 'skills', name: 'Skills: IoT & Hardware', delay: 80 },
    { sel: '.skill-category-card:nth-child(2)', group: 'skills', name: 'Skills: Frontend Web', delay: 260 },
    { sel: '.skill-category-card:nth-child(3)', group: 'skills', name: 'Skills: Tools & Database', delay: 440 },
    // 4. Projects section group (Assembles on scroll)
    { sel: '.project-card:nth-child(1)', group: 'projects', name: 'Project: Smart Farm ESP32', delay: 80 },
    { sel: '.project-card:nth-child(2)', group: 'projects', name: 'Project: IT Academy Hub', delay: 300 }
  ];

  const layerCountEl = document.getElementById('swarm-layer-count');

  // Mark all elements as built initially to guarantee 100% instant visibility
  elementsToBuild.forEach(item => {
    const el = document.querySelector(item.sel);
    if (el) {
      el.classList.add('swarm-built');
      el.dataset.buildGroup = item.group;
      el.dataset.buildName = item.name;
      el.dataset.buildDelay = item.delay;
    }
  });

  currentLayerCount = 0;
  if (layerCountEl) {
    layerCountEl.textContent = `0 / ${totalLayers} layers`;
  }

  // 1. Assemble Hero section elements on load
  const heroElements = document.querySelectorAll('[data-build-group="hero"]');
  heroElements.forEach(el => {
    const delay = parseInt(el.dataset.buildDelay || '0', 10);
    setTimeout(() => {
      assembleElement(el);
    }, delay);
  });

  // 2. Build-on-Scroll via IntersectionObserver (Enhanced for zero-empty scroll)
  const pendingScrollElements = document.querySelectorAll('.swarm-pending-build:not([data-build-group="hero"])');
  pendingScrollElements.forEach(el => {
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight + 250) {
      assembleElement(el);
    }
  });

  if ('IntersectionObserver' in window) {
    const scrollObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const el = entry.target;
          if (!el.classList.contains('swarm-built')) {
            assembleElement(el);
            scrollObserver.unobserve(el);
          }
        }
      });
    }, {
      rootMargin: '0px 0px 250px 0px',
      threshold: 0.01
    });

    const scrollElements = document.querySelectorAll('.swarm-pending-build:not([data-build-group="hero"])');
    scrollElements.forEach(el => scrollObserver.observe(el));
  }

  // 3. Active Mouse Scroll Wheel & Touch Scroll Listener
  window.addEventListener('scroll', () => {
    const pending = document.querySelectorAll('.swarm-pending-build');
    pending.forEach(el => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight + 250) {
        assembleElement(el);
      }
    });
  }, { passive: true });

  // Safety net: ensure all elements are visible after 8 seconds
  setTimeout(() => {
    document.querySelectorAll('.swarm-pending-build').forEach(el => {
      el.classList.remove('swarm-pending-build');
      el.classList.add('swarm-built');
    });
    checkBuildCompletion();
  }, 8000);
}

/* ==========================================================================
   Part 4: Interactions, Web Audio Chime, Sparkles & Greeting Typewriter
   ========================================================================== */
let audioMuted = false;
let audioCtx = null;
let greetingIndex = 0;
let typingTimer = null;

const devGreetings = [
  'สวัสดีครับ! ยินดีที่ได้รู้จักครับ',
  'ขอบคุณที่แวะมาชมพอร์ตโฟลิโอของผมนะครับ',
  'กำลังมองหานักพัฒนาเว็บและระบบ IoT อยู่ใช่ไหมครับ?',
  'อยากเก่ง ก็ต้องลงมือทำ! มาสร้างโปรเจกต์เจ๋งๆ กันครับ',
  'ระบบ Smart Farm ESP32 และ IT Academy พร้อมต่อยอดครับ'
];

function renderIconify(iconName, extraClass = '') {
  const cls = extraClass ? ` class="${extraClass}"` : '';
  return `<iconify-icon icon="${iconName}"${cls} noobserver aria-hidden="true"></iconify-icon>`;
}

function playChimeSound(freq = 587.33, duration = 0.28) {
  if (audioMuted) return;

  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    if (!audioCtx) {
      audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.5, audioCtx.currentTime + duration);

    gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch (err) {
    // Ignore autoplay restriction warnings
  }
}

function createSparkles(x, y) {
  const count = 24;
  const symbols = ['lucide:sparkles', 'lucide:code-2', 'lucide:rocket', 'lucide:zap', 'lucide:star', 'lucide:cpu'];
  const colors = ['#e11d48', '#38bdf8', '#c084fc', '#fef08a', '#ffffff', '#4ade80'];

  for (let i = 0; i < count; i++) {
    const p = document.createElement('span');
    p.className = 'sparkle-particle';

    if (Math.random() > 0.4) {
      p.innerHTML = renderIconify(symbols[Math.floor(Math.random() * symbols.length)]);
      p.style.fontSize = `${Math.random() * 12 + 14}px`;
      p.style.color = colors[Math.floor(Math.random() * colors.length)];
    } else {
      const size = Math.random() * 8 + 4;
      p.style.width = `${size}px`;
      p.style.height = `${size}px`;
      p.style.borderRadius = '50%';
      const color = colors[Math.floor(Math.random() * colors.length)];
      p.style.background = color;
      p.style.boxShadow = `0 0 10px ${color}`;
    }

    const angle = Math.random() * 2 * Math.PI;
    const distance = Math.random() * 130 + 30;
    const dx = Math.cos(angle) * distance;
    const dy = Math.sin(angle) * distance;

    p.style.left = `${x}px`;
    p.style.top = `${y}px`;
    p.style.setProperty('--dx', `${dx}px`);
    p.style.setProperty('--dy', `${dy}px`);

    document.body.appendChild(p);

    p.addEventListener('animationend', () => p.remove());
  }
}

function typeWriter(text, element, speed = 25) {
  if (typingTimer) clearInterval(typingTimer);
  element.textContent = '';
  let i = 0;

  typingTimer = setInterval(() => {
    if (i < text.length) {
      element.textContent += text.charAt(i);
      i++;
    } else {
      clearInterval(typingTimer);
    }
  }, speed);
}

function handleGreetingAction(event) {
  const msgEl = document.getElementById('greetingmassege');
  const greeting = devGreetings[greetingIndex];
  greetingIndex = (greetingIndex + 1) % devGreetings.length;

  if (msgEl) {
    typeWriter(greeting, msgEl);
  }

  const rect = event.target.getBoundingClientRect();
  createSparkles(rect.left + rect.width / 2, rect.top + rect.height / 2);
  playChimeSound(659.25, 0.35); // E5 note chime
}

function initInteractions() {
  const greetingBtn = document.getElementById('greetingBtn');
  const heroGreeting = document.getElementById('heroGreetingTrigger');
  const audioToggleBtn = document.getElementById('audioToggleBtn');
  const swarmSoundBtn = document.getElementById('swarmSoundBtn');

  if (greetingBtn) greetingBtn.addEventListener('click', handleGreetingAction);
  if (heroGreeting) heroGreeting.addEventListener('click', (e) => {
    handleGreetingAction(e);
    const aboutSection = document.getElementById('about');
    if (aboutSection) aboutSection.scrollIntoView({ behavior: 'smooth' });
  });

  const toggleAudio = () => {
    audioMuted = !audioMuted;
    const iconHtml = renderIconify(audioMuted ? 'lucide:volume-x' : 'lucide:volume-2');
    if (audioToggleBtn) audioToggleBtn.innerHTML = iconHtml;
    if (swarmSoundBtn) swarmSoundBtn.innerHTML = iconHtml;
  };

  if (audioToggleBtn) audioToggleBtn.addEventListener('click', toggleAudio);
  if (swarmSoundBtn) swarmSoundBtn.addEventListener('click', toggleAudio);
}

// Global visitor state
let visitorName = '';

// Initial boot
function bootApplication() {
  window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  initThreeBackground();
  initParallax();
  initSwarmSimulation();
  setupProgressiveBuild();
  initInteractions();
  initPersonalizedWelcome();
  initCostEstimator();
  // Vibe Coding 2.0 Features
  initThemeToggle();
  initProjectFilter();
  initProjectModal();
  initContactForm();
  initRegisterForm();
  // Editorial Renovation Engine (Aperture Row, Embers & Lithos)
  initSmoothScrollReveals();
  initHeaderScrollEffect();
  initSpotlightGlow();
  initCursorPill();
  initCountUpStats();
  initTurntableTilt();
  // Grand Dynamic Renovation: Audio, X-Ray, Turntable & Bench
  initTactileAudio();
  initXRaySpotlight();
  initTurntablePinouts();
  initTelemetryBench();
  // Epic Hologram & Spark Physics
  initCardHologramPhysics();
  initSparkBurstEngine();
  // Aperture Row Rotating Dials & 9-Blade Iris Calibration
  initAboutApertureIris();
  initApertureDials();
  // Stride 3D Curved Arc Project Catalog Carousel
  initStrideProjectCarousel();
}

window.addEventListener('load', () => {
  window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
});

/* ==========================================================================
   Part 5: Course Assignments (ระบบต้อนรับ และระบบคำนวณค่าบริการพัฒนาเว็บไซต์)
   ========================================================================== */

/**
 * ส่วนที่ 1: ระบบข้อความต้อนรับผู้เข้าชม (Personalized Welcome)
 * - ใช้ prompt() เพื่อรับชื่อผู้เข้าชมเว็บไซต์
 * - ใช้ตัวแปร visitorName จัดเก็บชื่อผู้เข้าชม
 * - แสดงข้อความต้อนรับบนหน้าเว็บไซต์ เช่น "ยินดีต้อนรับคุณ [ชื่อ] เข้าสู่เว็บไซต์ Portfolio ของฉัน"
 */
// visitorName is declared in global state above

function promptVisitorName() {
  let inputName = null;
  if (typeof prompt === 'function') {
    inputName = prompt('ยินดีต้อนรับสู่ Portfolio! กรุณากรอกชื่อของคุณ:');
  }

  // ใช้ตัวแปรจัดเก็บชื่อผู้เข้าชม พร้อมกำหนดค่าเริ่มต้นกรณีไม่ได้กรอก
  if (inputName && inputName.trim() !== '') {
    visitorName = inputName.trim();
  } else {
    visitorName = 'ผู้เข้าชม';
  }

  // แสดงข้อความต้อนรับบนหน้าเว็บไซต์
  const welcomeMsgEl = document.getElementById('welcomeMessage');
  if (welcomeMsgEl) {
    welcomeMsgEl.innerHTML = `ยินดีต้อนรับคุณ <strong>${visitorName}</strong> เข้าสู่เว็บไซต์ Portfolio ของฉัน`;
  }
}

function initPersonalizedWelcome() {
  // กำหนดข้อความต้อนรับเริ่มต้นทันที เพื่อไม่ให้หน้าเว็บค้างหรือว่างเปล่า
  const welcomeMessageEl = document.getElementById('welcomeMessage');
  if (welcomeMessageEl) {
    welcomeMessageEl.innerHTML = `ยินดีต้อนรับคุณ <strong>${visitorName || 'ผู้เข้าชม'}</strong> เข้าสู่เว็บไซต์ Portfolio ของฉัน`;
  }

  // ปุ่มสำหรับคลิกเพื่อเปลี่ยนชื่อผู้เข้าชมได้ตลอดเวลา
  const changeNameBtn = document.getElementById('changeNameBtn');
  if (changeNameBtn) {
    changeNameBtn.addEventListener('click', () => {
      promptVisitorName();
      if (typeof playChimeSound === 'function') {
        playChimeSound(587.33, 0.2);
      }
    });
  }
}

/**
 * ส่วนที่ 2: ระบบประมาณการค่าบริการพัฒนาเว็บไซต์ (Website Cost Estimator)
 * - กำหนดราคาค่าพัฒนาเว็บไซต์หน้าละ 500 บาท
 * - ใช้ prompt() รับจำนวนหน้าที่ต้องการ
 * - ใช้ Number() แปลงข้อมูลเป็นตัวเลข
 * - คำนวณค่าบริการทั้งหมด (จำนวนหน้า × 500)
 * - แสดงจำนวนหน้าและค่าบริการรวมบนหน้าเว็บไซต์
 */
function estimateWebsiteCost() {
  // กำหนดราคาค่าพัฒนาเว็บไซต์หน้าละ 500 บาท
  const pricePerPage = 500;

  // ใช้ prompt() รับจำนวนหน้าที่ต้องการ
  let inputPages = null;
  if (typeof prompt === 'function') {
    inputPages = prompt('กรุณาระบุจำนวนหน้าที่ต้องการพัฒนาเว็บไซต์ (ราคาหน้าละ 500 บาท):');
  }

  // กรณีผู้ใช้กด Cancel หรือปิดหน้าต่าง
  if (inputPages === null) {
    return;
  }

  // ใช้ Number() แปลงข้อมูลเป็นตัวเลข
  const pageCount = Number(inputPages);

  const displayPageEl = document.getElementById('estPageCount');
  const displayTotalEl = document.getElementById('estTotalPrice');
  const remarkEl = document.getElementById('estRemark');

  // ตรวจสอบความถูกต้องของข้อมูล (ต้องเป็นตัวเลขที่มากกว่า 0)
  if (isNaN(pageCount) || pageCount <= 0 || !Number.isInteger(pageCount)) {
    if (typeof alert === 'function') {
      alert('กรุณากรอกจำนวนหน้าเป็นตัวเลขจำนวนเต็มบวกที่ถูกต้องครับ (เช่น 1, 2, 5)');
    }
    if (displayPageEl) displayPageEl.textContent = '-';
    if (displayTotalEl) displayTotalEl.textContent = '-';
    if (remarkEl) {
      remarkEl.textContent = '* ข้อมูลไม่ถูกต้อง กรุณากดคำนวณใหม่อีกครั้ง';
      remarkEl.style.color = '#ff4d6d';
    }
    return;
  }

  // คำนวณค่าบริการทั้งหมด (จำนวนหน้า × 500)
  const totalPrice = pageCount * pricePerPage;

  // แสดงจำนวนหน้าและค่าบริการรวมบนหน้าเว็บไซต์
  if (displayPageEl) {
    displayPageEl.textContent = `${pageCount.toLocaleString()} หน้า`;
  }
  if (displayTotalEl) {
    displayTotalEl.textContent = `${totalPrice.toLocaleString()} บาท`;
  }
  if (remarkEl) {
    remarkEl.textContent = `* คำนวณเรียบร้อย: ${pageCount} หน้า × 500 บาท = ${totalPrice.toLocaleString()} บาท`;
    remarkEl.style.color = '#38bdf8';
  }

  // เล่นเสียง Synthesizer ยืนยันการคำนวณ (ถ้ามี)
  if (typeof playChimeSound === 'function') {
    playChimeSound(880, 0.25);
  }
}

function initCostEstimator() {
  const calcBtn = document.getElementById('calcCostBtn');
  if (calcBtn) {
    calcBtn.addEventListener('click', estimateWebsiteCost);
  }
}



/* ==========================================================================
   Part 6: Vibe Coding 2.0 Features
   - 01: Project Filter (ระบบกรองผลงานตามหมวดหมู่)
   - 02: Contact Form with Validation (แบบฟอร์มติดต่อพร้อมตรวจสอบข้อมูล)
   - 03: Dark Mode / Light Mode Switch (ระบบสลับธีมมืดและสว่าง)
   - 04: Project Details Modal Popup (หน้าต่างแสดงรายละเอียดผลงานเพิ่มเติม)
   ========================================================================== */

/**
 * 03. Dark / Light Mode Switcher
 * - จัดการสลับธีมระหว่าง Dark Mode (ค่าเริ่มต้น) และ Light Mode
 * - จดจำค่าที่ผู้ใช้เลือกลงใน localStorage
 * - อัปเดตไอคอนปุ่ม (🌙 <-> ☀️) และปรับแต่งบรรยากาศสีสัน
 */
function initThemeToggle() {
  const themeBtn = document.getElementById('themeToggleBtn');
  if (!themeBtn) return;

  // ตรวจสอบค่าธีมที่บันทึกไว้ใน localStorage
  const savedTheme = localStorage.getItem('portfolio-theme') || 'dark';
  if (savedTheme === 'light') {
    document.body.classList.add('light-mode');
    themeBtn.innerHTML = renderIconify('lucide:sun');
  } else {
    document.body.classList.remove('light-mode');
    themeBtn.innerHTML = renderIconify('lucide:moon');
  }

  themeBtn.addEventListener('click', () => {
    document.body.classList.toggle('light-mode');
    const isLight = document.body.classList.contains('light-mode');
    themeBtn.innerHTML = renderIconify(isLight ? 'lucide:sun' : 'lucide:moon');
    localStorage.setItem('portfolio-theme', isLight ? 'light' : 'dark');

    // เล่นเสียง Effect ตอบสนองการกดปุ่ม
    if (typeof playChimeSound === 'function') {
      playChimeSound(784, 0.2); // G5 chime note
    }
  });
}

/**
 * 01. Project Filter System
 * - กรองผลงานตามหมวดหมู่: ทั้งหมด (all), IoT & Hardware (iot), Web Application (web)
 * - สลับสถานะ active ของปุ่มตัวกรอง
 * - ซ่อน/แสดงการ์ดผลงานอย่างลื่นไหล
 */
function initProjectFilter() {
  const filterBtns = document.querySelectorAll('.filter-btn');
  const projectCards = document.querySelectorAll('.project-card');
  if (!filterBtns.length || !projectCards.length) return;

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      // อัปเดตสถานะปุ่มที่ถูกเลือก
      filterBtns.forEach(b => {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');

      const filterVal = btn.getAttribute('data-filter');

      // ซ่อนหรือแสดงผลงานตามหมวดหมู่
      projectCards.forEach(card => {
        const category = card.getAttribute('data-category');
        if (filterVal === 'all' || category === filterVal) {
          card.classList.remove('is-hidden');
        } else {
          card.classList.add('is-hidden');
        }
      });

      window.__projectSyncLock = true;
      if (window.__catalogCarousel && typeof window.__catalogCarousel.setFilter === 'function') {
        window.__catalogCarousel.setFilter(filterVal);
      }
      if (window.__projectsDial && typeof window.__projectsDial.setFilter === 'function') {
        window.__projectsDial.setFilter(filterVal);
      }
      window.__projectSyncLock = false;

      if (typeof playChimeSound === 'function') {
        playChimeSound(659.25, 0.15); // E5 chime
      }
    });
  });
}

/**
 * 04. Project Details Modal Popup
 * - จัดเก็บข้อมูลรายละเอียดเชิงลึกของแต่ละผลงาน
 * - เปิดหน้าต่างป๊อปอัปแสดงชื่อผลงาน หมวดหมู่ คำอธิบาย จุดเด่น และเทคโนโลยี
 * - รองรับการปิดหน้าต่างด้วยปุ่มกากบาท ปุ่มปิด คลิกพื้นหลัง หรือกดปุ่ม Escape
 */
const projectDetailsData = {
  smartfarm: {
    title: '1. ระบบ Smart Farm ด้วย ESP32',
    tag: 'HARDWARE & IOT',
    desc: 'ระบบฟาร์มอัจฉริยะที่ใช้ ESP32 ในการควบคุมเซนเซอร์วัดความชื้นในดิน อุณหภูมิ และความเข้มแสง พร้อมหน้าเว็บ Dashboard ควบคุมแบบเรียลไทม์ผ่าน WiFi จัดการสั่งรดน้ำอัตโนมัติ',
    highlights: [
      'เชื่อมต่อเซนเซอร์ตรวจวัดสภาพแวดล้อม (DHT22, Soil Moisture Sensor, LDR)',
      'หน้าเว็บ Web Dashboard สำหรับมอนิเตอร์และสั่งเปิด/ปิดวาล์วน้ำได้ทุกที่ผ่านอินเทอร์เน็ต',
      'ระบบทำงานอัตโนมัติทันทีเมื่อค่าความชื้นในดินต่ำกว่าเกณฑ์ที่กำหนด',
      'แปลงข้อมูลสถิติสภาพแวดล้อมย้อนหลังแสดงผลเป็นกราฟแนวโน้มแบบเรียลไทม์'
    ],
    tech: ['ESP32', 'C++', 'Web Dashboard', 'Automation', 'Sensors'],
    link: null
  },
  itacademy: {
    title: '2. เว็บไซต์เรียนรู้ IT Academy',
    tag: 'WEB PLATFORM',
    desc: 'แพลตฟอร์มการเรียนรู้ออนไลน์สำหรับผู้สนใจด้านเทคโนโลยีสารสนเทศ รวบรวมหลักสูตร สื่อการสอน และแบบทดสอบเกี่ยวกับ IoT, Network, และ Web Application',
    highlights: [
      'ระบบแสดงหลักสูตรและเนื้อหาบทเรียนเป็นหมวดหมู่อย่างเป็นระเบียบ',
      'ออกแบบ UI ทันสมัย รองรับทั้งคอมพิวเตอร์และโทรศัพท์มือถือ (Responsive Web)',
      'มีแบบทดสอบและลิงก์แหล่งเรียนรู้เพิ่มเติมในสายงานเทคโนโลยี',
      'เชื่อมต่อกับ Vercel สำหรับการ Deploy และเปิดใช้งานจริงบนออนไลน์'
    ],
    tech: ['Web Application', 'HTML5/CSS3', 'JavaScript', 'PHP', 'Education'],
    link: 'https://it-academy-online.vercel.app/'
  },
  smartdetect: {
    title: '3. ระบบตรวจจับวัตถุอัจฉริยะ (Smart Detection)',
    tag: 'HARDWARE & IOT',
    desc: 'ระบบเฝ้าระวังและตรวจจับความเคลื่อนไหวผ่านเซนเซอร์และ ESP32 ส่งสัญญาณแจ้งเตือนอัตโนมัติแบบเรียลไทม์ เพิ่มความปลอดภัยให้สถานที่',
    highlights: [
      'ตรวจจับความเคลื่อนไหวด้วยเซนเซอร์อินฟราเรด (PIR Sensor) แบบแม่นยำ',
      'แจ้งเตือนสถานะทันทีเมื่อพบความเคลื่อนไหวผิดปกติ',
      'รองรับการส่งข้อมูลผ่านโพรโทคอล MQTT สำหรับระบบ Smart Security',
      'ประหยัดพลังงานด้วยระบบ Standby อัจฉริยะ'
    ],
    tech: ['ESP32', 'PIR Sensor', 'MQTT Protocol', 'IoT Security'],
    link: null
  },
  bloompetal: {
    title: '4. Bloom & Petal ร้านดอกไม้ออนไลน์',
    tag: 'WEB PLATFORM',
    desc: 'เว็บแอปพลิเคชันระบบสั่งซื้อสินค้าออนไลน์สำหรับร้านดอกไม้ รองรับระบบตะกร้าสินค้า (Cart), ค้นหาสินค้า และออกแบบหน้าเว็บแบบ Responsive',
    highlights: [
      'ระบบแคตตาล็อกสินค้าพร้อมตัวกรองประเภทช่อดอกไม้และของขวัญ',
      'ระบบตะกร้าสินค้าแบบเรียลไทม์ (Cart Management) คำนวณยอดเงินอัตโนมัติ',
      'หน้าเว็บรองรับ Mobile-First Design แสดงผลสวยงามบนสมาร์ตโฟน',
      'โครงสร้างโค้ด HTML5 / CSS3 / Vanilla JS ประสิทธิภาพสูง'
    ],
    tech: ['HTML5 / CSS3', 'JavaScript', 'Firebase Hosting', 'E-Commerce UI'],
    link: null
  }
};

function initProjectModal() {
  const modal = document.getElementById('projectModal');
  if (!modal) return;

  const backdrop = document.getElementById('modalBackdrop');
  const closeBtn = document.getElementById('modalCloseBtn');
  const cancelBtn = document.getElementById('modalCancelBtn');
  const titleEl = document.getElementById('modalTitle');
  const tagEl = document.getElementById('modalTag');
  const descEl = document.getElementById('modalDesc');
  const highlightsEl = document.getElementById('modalHighlights');
  const techTagsEl = document.getElementById('modalTechTags');
  const liveLinkEl = document.getElementById('modalLiveLink');

  const openModal = (key) => {
    const data = projectDetailsData[key];
    if (!data) return;

    if (titleEl) titleEl.textContent = data.title;
    if (tagEl) tagEl.textContent = data.tag;
    if (descEl) descEl.textContent = data.desc;

    if (highlightsEl) {
      highlightsEl.innerHTML = '';
      data.highlights.forEach(h => {
        const li = document.createElement('li');
        li.textContent = h;
        highlightsEl.appendChild(li);
      });
    }

    if (techTagsEl) {
      techTagsEl.innerHTML = '';
      data.tech.forEach(t => {
        const span = document.createElement('span');
        span.textContent = t;
        techTagsEl.appendChild(span);
      });
    }

    if (liveLinkEl) {
      if (data.link) {
        liveLinkEl.href = data.link;
        liveLinkEl.style.display = 'inline-flex';
      } else {
        liveLinkEl.style.display = 'none';
      }
    }

    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';

    if (typeof playChimeSound === 'function') {
      playChimeSound(700, 0.2);
    }
  };

  const closeModal = () => {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  };

  document.querySelectorAll('.btn-project-detail').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const key = btn.getAttribute('data-project');
      openModal(key);
    });
  });

  if (closeBtn) closeBtn.addEventListener('click', closeModal);
  if (cancelBtn) cancelBtn.addEventListener('click', closeModal);
  if (backdrop) backdrop.addEventListener('click', closeModal);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('is-open')) {
      closeModal();
    }
  });
}

/**
 * 02. Contact Form with Input Validation
 * - ตรวจสอบความถูกต้องของข้อมูล (Validation):
 *   1) ชื่อ: ต้องไม่ว่าง และมีความยาวอย่างน้อย 2 ตัวอักษร
 *   2) อีเมล: ต้องไม่ว่าง และเป็นรูปแบบอีเมลที่ถูกต้อง (name@example.com)
 *   3) ข้อความ: ต้องไม่ว่าง และมีความยาวอย่างน้อย 5 ตัวอักษร
 * - แสดงข้อความแจ้งเตือนข้อผิดพลาดใต้ช่องกรอกแบบเรียลไทม์
 * - แสดงกล่องข้อความแจ้งเตือนความสำเร็จ (Success Banner) พร้อมจำลองการทำงานโดยไม่ต้องส่งอีเมลจริง
 */
function initContactForm() {
  const form = document.getElementById('contactForm');
  if (!form) return;

  const nameInput = document.getElementById('contactName');
  const emailInput = document.getElementById('contactEmail');
  const messageInput = document.getElementById('contactMessage');

  const nameError = document.getElementById('nameError');
  const emailError = document.getElementById('emailError');
  const messageError = document.getElementById('messageError');
  const statusBox = document.getElementById('contactStatus');

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  // Real-time clear error upon input
  if (nameInput) {
    nameInput.addEventListener('input', () => {
      nameInput.classList.remove('is-invalid');
      if (nameError) nameError.textContent = '';
    });
  }
  if (emailInput) {
    emailInput.addEventListener('input', () => {
      emailInput.classList.remove('is-invalid');
      if (emailError) emailError.textContent = '';
    });
  }
  if (messageInput) {
    messageInput.addEventListener('input', () => {
      messageInput.classList.remove('is-invalid');
      if (messageError) messageError.textContent = '';
    });
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    let isValid = true;

    // Reset error messages and status
    if (nameError) nameError.textContent = '';
    if (emailError) emailError.textContent = '';
    if (messageError) messageError.textContent = '';
    if (statusBox) {
      statusBox.style.display = 'none';
      statusBox.className = 'contact-status-box';
    }

    // 1. ตรวจสอบชื่อ
    const nameVal = nameInput ? nameInput.value.trim() : '';
    if (!nameVal) {
      if (nameError) nameError.textContent = 'กรุณากรอกชื่อของคุณ';
      if (nameInput) nameInput.classList.add('is-invalid');
      isValid = false;
    } else if (nameVal.length < 2) {
      if (nameError) nameError.textContent = 'ชื่อต้องมีความยาวอย่างน้อย 2 ตัวอักษร';
      if (nameInput) nameInput.classList.add('is-invalid');
      isValid = false;
    }

    // 2. ตรวจสอบอีเมล
    const emailVal = emailInput ? emailInput.value.trim() : '';
    if (!emailVal) {
      if (emailError) emailError.textContent = 'กรุณากรอกอีเมลของคุณ';
      if (emailInput) emailInput.classList.add('is-invalid');
      isValid = false;
    } else if (!emailRegex.test(emailVal)) {
      if (emailError) emailError.textContent = 'รูปแบบอีเมลไม่ถูกต้อง (เช่น example@mail.com)';
      if (emailInput) emailInput.classList.add('is-invalid');
      isValid = false;
    }

    // 3. ตรวจสอบข้อความ
    const msgVal = messageInput ? messageInput.value.trim() : '';
    if (!msgVal) {
      if (messageError) messageError.textContent = 'กรุณากรอกข้อความที่คุณต้องการติดต่อ';
      if (messageInput) messageInput.classList.add('is-invalid');
      isValid = false;
    } else if (msgVal.length < 5) {
      if (messageError) messageError.textContent = 'ข้อความต้องมีความยาวอย่างน้อย 5 ตัวอักษร';
      if (messageInput) messageInput.classList.add('is-invalid');
      isValid = false;
    }

    // หากข้อมูลไม่ถูกต้อง หยุดการทำงานและส่งเสียงเตือน
    if (!isValid) {
      if (typeof playChimeSound === 'function') {
        playChimeSound(330, 0.2); // Low frequency alert chime
      }
      return;
    }

    // จำลองการส่งข้อมูลสำเร็จ และแสดงข้อความแจ้งเตือน
    if (statusBox) {
      statusBox.className = 'contact-status-box success';
      statusBox.innerHTML = `<strong>${renderIconify('lucide:check-circle-2', 'status-icon')} ส่งข้อความสำเร็จ!</strong> ขอบคุณคุณ <strong>${nameVal}</strong> ทางเราได้รับข้อความของคุณเรียบร้อยแล้ว และจะติดต่อกลับไปยัง <em>${emailVal}</em> โดยเร็ว (จำลองการทำงานโดยไม่จำเป็นต้องส่งอีเมลจริง)`;
      statusBox.style.display = 'block';
    }

    // ล้างข้อมูลในฟอร์มหลังส่งสำเร็จ
    form.reset();

    // เล่นเสียงยืนยันความสำเร็จ
    if (typeof playChimeSound === 'function') {
      playChimeSound(880, 0.3); // High frequency success chime
    }
  });
}

/**
 * 05. Member Registration Form (งานที่ 12 เพิ่มเมนูสมัครสมาชิกด้วย HTML Form)
 * - ทำงานร่วมกับการตรวจสอบความถูกต้องแบบ HTML5 (required, email, minlength, pattern)
 * - รองรับปุ่มแสดง/ซ่อนรหัสผ่าน, ปุ่มล้างข้อมูล (reset) และแสดงสรุปผลการสมัครสมาชิก
 */
function initRegisterForm() {
  const form = document.getElementById('registerForm');
  if (!form) return;

  const passwordInput = document.getElementById('regPassword');
  const togglePasswordBtn = document.getElementById('togglePasswordBtn');
  const statusBox = document.getElementById('registerStatus');
  const submitBtn = document.getElementById('registerSubmitBtn');

  const escapeHtml = (value) => String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

  const formatThaiDate = (isoDate) => {
    if (!isoDate) return '-';
    const parts = isoDate.split('-');
    if (parts.length !== 3) return isoDate;
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  };

  if (togglePasswordBtn && passwordInput) {
    togglePasswordBtn.addEventListener('click', () => {
      const isHidden = passwordInput.type === 'password';
      passwordInput.type = isHidden ? 'text' : 'password';
      togglePasswordBtn.innerHTML = renderIconify(isHidden ? 'lucide:eye-off' : 'lucide:eye');
      togglePasswordBtn.setAttribute('aria-pressed', isHidden ? 'true' : 'false');
    });
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const fullName = document.getElementById('regFullName')?.value.trim() || '';
    const email = document.getElementById('regEmail')?.value.trim() || '';
    const phone = document.getElementById('regPhone')?.value.trim() || '';
    const birthdate = document.getElementById('regBirthdate')?.value || '';
    const education = document.getElementById('regEducation')?.value || '-';
    const gender = form.querySelector('input[name="gender"]:checked')?.value || '-';
    const hobbies = Array.from(form.querySelectorAll('input[name="hobbies"]:checked'))
      .map(el => el.value);
    const hobbiesText = hobbies.length ? hobbies.join(', ') : 'ไม่ได้ระบุ';

    if (statusBox) {
      statusBox.className = 'register-status-box success';
      statusBox.innerHTML = `
        <div class="register-status-title">${renderIconify('lucide:check-circle-2', 'status-icon')} สมัครสมาชิกสำเร็จ!</div>
        <p>ยินดีต้อนรับคุณ <strong>${escapeHtml(fullName)}</strong> เข้าสู่ระบบสมาชิกของ Pongsakorn Portfolio เรียบร้อยแล้ว</p>
        <div class="register-summary-grid">
          <div class="register-summary-item">
            <span class="register-summary-label">ชื่อ-นามสกุล</span>
            <span class="register-summary-value">${escapeHtml(fullName)}</span>
          </div>
          <div class="register-summary-item">
            <span class="register-summary-label">อีเมล</span>
            <span class="register-summary-value">${escapeHtml(email)}</span>
          </div>
          <div class="register-summary-item">
            <span class="register-summary-label">เบอร์โทรศัพท์</span>
            <span class="register-summary-value">${escapeHtml(phone)}</span>
          </div>
          <div class="register-summary-item">
            <span class="register-summary-label">วันเดือนปีเกิด</span>
            <span class="register-summary-value">${escapeHtml(formatThaiDate(birthdate))}</span>
          </div>
          <div class="register-summary-item">
            <span class="register-summary-label">เพศ</span>
            <span class="register-summary-value">${escapeHtml(gender)}</span>
          </div>
          <div class="register-summary-item">
            <span class="register-summary-label">ระดับการศึกษา</span>
            <span class="register-summary-value">${escapeHtml(education)}</span>
          </div>
          <div class="register-summary-item" style="grid-column: 1 / -1;">
            <span class="register-summary-label">งานอดิเรก</span>
            <span class="register-summary-value">${escapeHtml(hobbiesText)}</span>
          </div>
        </div>
      `;
      statusBox.style.display = 'block';
      statusBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    if (typeof playChimeSound === 'function') {
      playChimeSound(880, 0.3);
    }

    if (typeof createSparkles === 'function' && submitBtn) {
      const rect = submitBtn.getBoundingClientRect();
      createSparkles(rect.left + rect.width / 2, rect.top + rect.height / 2);
    }
  });

  form.addEventListener('reset', () => {
    if (statusBox) {
      statusBox.style.display = 'none';
      statusBox.className = 'register-status-box';
      statusBox.innerHTML = '';
    }
    if (passwordInput && togglePasswordBtn) {
      passwordInput.type = 'password';
      togglePasswordBtn.innerHTML = renderIconify('lucide:eye');
      togglePasswordBtn.setAttribute('aria-pressed', 'false');
    }
    if (typeof playChimeSound === 'function') {
      playChimeSound(440, 0.15);
    }
  });
}


/* ==========================================================================
   Part 7: Editorial Renovation Engine (Aperture Row, Embers Foundry & Lithos)
   - Smooth Scroll Reveals with cubic ease-out
   - Sticky Header Dynamic Compression
   - Interactive Mouse Spotlight Glow (0.1 lerp smoothing)
   - Floating Cursor Pill Indicator
   - Animated Count-Up Numbers
   - 3D Turntable Plate Tilt Physics
   ========================================================================== */

/**
 * 1. Smooth Scroll Reveals with IntersectionObserver
 * - Adds .in class to .reveal elements as they enter the screen
 */
function initSmoothScrollReveals() {
  const reveals = document.querySelectorAll('.reveal');
  if (!reveals.length) return;

  const revealEl = (el) => {
    if (!el.classList.contains('in')) {
      el.classList.add('in');
    }
  };

  // 1. Immediately reveal elements that are already within or near viewport
  reveals.forEach(el => {
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight + 250) {
      revealEl(el);
    }
  });

  // 2. High-performance IntersectionObserver with generous 250px rootMargin
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          revealEl(entry.target);
          observer.unobserve(entry.target);
        }
      });
    }, {
      threshold: 0.01,
      rootMargin: '0px 0px 250px 0px'
    });

    reveals.forEach(el => {
      if (!el.classList.contains('in')) {
        observer.observe(el);
      }
    });
  } else {
    reveals.forEach(revealEl);
  }

  // 3. Fallback active scroll listener so fast scroll actions reveal instantly without empty gaps
  window.addEventListener('scroll', () => {
    reveals.forEach(el => {
      if (!el.classList.contains('in')) {
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight + 250) {
          revealEl(el);
        }
      }
    });
  }, { passive: true });
}

/**
 * 2. Sticky Header Dynamic Compression on Scroll
 * - Compresses header height from 84px to 68px when scrolling past 36px
 */
function initHeaderScrollEffect() {
  const header = document.querySelector('.site-header');
  if (!header) return;

  const onScroll = () => {
    const y = window.scrollY || window.pageYOffset;
    if (y > 36) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

/**
 * 3. Interactive Mouse Spotlight Glow (Lithos Inspired Smooth Lerp)
 * - Glides a soft radial lighting layer across the background
 */
function initSpotlightGlow() {
  const spotlight = document.getElementById('spotlightGlow');
  if (!spotlight) return;

  let mouseX = window.innerWidth / 2;
  let mouseY = window.innerHeight / 2;
  let smoothX = mouseX;
  let smoothY = mouseY;
  let hasMoved = false;

  window.addEventListener('pointermove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    if (!hasMoved) {
      hasMoved = true;
      smoothX = mouseX;
      smoothY = mouseY;
      spotlight.style.opacity = '1';
    }
  }, { passive: true });

  function render() {
    if (hasMoved) {
      smoothX += (mouseX - smoothX) * 0.1;
      smoothY += (mouseY - smoothY) * 0.1;
      spotlight.style.transform = `translate3d(${smoothX.toFixed(1)}px, ${smoothY.toFixed(1)}px, 0)`;
    }
    requestAnimationFrame(render);
  }
  requestAnimationFrame(render);
}

/**
 * 4. Floating Cursor Pill Indicator (Aperture Row Inspired)
 * - Follows cursor and activates when hovering interactive cards
 */
function initCursorPill() {
  const pill = document.getElementById('cursorPill');
  const pillText = document.getElementById('cursorPillText');
  if (!pill) return;

  let mouseX = -100;
  let mouseY = -100;
  let pillX = -100;
  let pillY = -100;

  window.addEventListener('pointermove', (e) => {
    mouseX = e.clientX + 16;
    mouseY = e.clientY + 16;
  }, { passive: true });

  function update() {
    pillX += (mouseX - pillX) * 0.18;
    pillY += (mouseY - pillY) * 0.18;
    pill.style.transform = `translate3d(${pillX.toFixed(1)}px, ${pillY.toFixed(1)}px, 0)`;
    requestAnimationFrame(update);
  }
  requestAnimationFrame(update);

  const interactiveTargets = document.querySelectorAll(
    '.project-card, .btn-project-detail, .btn-project-visit, .stat-card, .btn-calc, .skill-category-card'
  );
  interactiveTargets.forEach(target => {
    target.addEventListener('pointerenter', () => {
      if (window.innerWidth >= 860) {
        if (target.classList.contains('project-card')) {
          if (pillText) pillText.textContent = 'EXPLORE PROJECT';
        } else if (target.classList.contains('btn-calc')) {
          if (pillText) pillText.textContent = 'CALCULATE';
        } else if (target.classList.contains('skill-category-card')) {
          if (pillText) pillText.textContent = 'VIEW STACK';
        } else {
          if (pillText) pillText.textContent = 'INTERACT';
        }
        pill.classList.add('visible');
      }
    });
    target.addEventListener('pointerleave', () => {
      pill.classList.remove('visible');
    });
  });
}

/**
 * 5. Animated Count-Up Numbers (Aperture Row "The Bench" Inspired)
 * - Smoothly ticks numbers upward when scrolled into view
 */
function initCountUpStats() {
  const stats = document.querySelectorAll('.stat-num[data-target]');
  if (!stats.length) return;

  let started = false;
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting && !started) {
        started = true;
        stats.forEach(el => {
          const target = parseFloat(el.getAttribute('data-target')) || 0;
          const suffix = el.getAttribute('data-suffix') || '';
          const prefix = el.getAttribute('data-prefix') || '';
          const isInt = Number.isInteger(target);
          const startTime = performance.now();
          const duration = 1400;

          function frame(now) {
            const p = Math.min((now - startTime) / duration, 1);
            // Cubic ease out
            const eased = 1 - Math.pow(1 - p, 3);
            const current = target * eased;
            el.textContent = prefix + (isInt ? Math.round(current) : current.toFixed(1)) + suffix;
            if (p < 1) {
              requestAnimationFrame(frame);
            } else {
              el.textContent = prefix + target + suffix;
            }
          }
          requestAnimationFrame(frame);
        });
        observer.disconnect();
      }
    });
  }, { threshold: 0.25 });

  const grid = document.querySelector('.stats-grid');
  if (grid) observer.observe(grid);
}

/**
 * 6. 3D Turntable Plate Tilt Physics in Project Details Drawer
 * - Smooth cursor-driven perspective rotation (Aperture Row Inspired)
 */
function initTurntableTilt() {
  const turntable = document.querySelector('.modal-turntable');
  const visual = document.querySelector('.modal-turntable-visual');
  if (!turntable || !visual) return;

  turntable.addEventListener('pointermove', (e) => {
    const rect = turntable.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    const ry = Math.max(-14, Math.min(14, nx * 14));
    const rx = Math.max(-10, Math.min(10, -ny * 10));
    visual.style.transform = `rotateY(${ry.toFixed(2)}deg) rotateX(${rx.toFixed(2)}deg) scale(1.06)`;
  });

  turntable.addEventListener('pointerleave', () => {
    visual.style.transform = 'rotateY(0deg) rotateX(0deg) scale(1)';
  });
}

/* ==========================================================================
   Part 8: Advanced Interactive Engineering (Lithos & Aperture Row Inspired)
   ========================================================================== */

/**
 * 1. Tactile Web Audio Feedback Engine
 * - Synthesizes crisp mechanical microswitch clicks and telemetry pings
 */
let audioEnabled = true;

function getAudioContext() {
  if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playMechanicalRelaySound(tone = 'snap') {
  if (!audioEnabled) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Stage 1: Filtered noise snap (Microswitch contact strike)
    const bufferSize = Math.floor(ctx.sampleRate * 0.035);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.25));
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(tone === 'heavy' ? 1400 : 2400, now);
    filter.Q.setValueAtTime(3.5, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.25, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);

    // Stage 2: Low-frequency metallic body thud
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(tone === 'heavy' ? 110 : 160, now);
    osc.frequency.exponentialRampToValueAtTime(45, now + 0.05);

    oscGain.gain.setValueAtTime(0.2, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  } catch (err) {
    // Audio context may be restricted by autoplay policy
  }
}

function playTelemetryPingSound() {
  if (!audioEnabled) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(1046.5, now); // C6
    osc1.frequency.exponentialRampToValueAtTime(2093, now + 0.12); // C7

    oscGain.gain.setValueAtTime(0.18, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    osc1.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.23);
  } catch (err) {}
}

function initTactileAudio() {
  const audioBtn = document.getElementById('audioToggleBtn');
  if (audioBtn) {
    audioBtn.addEventListener('click', () => {
      audioEnabled = !audioEnabled;
      audioBtn.innerHTML = renderIconify(audioEnabled ? 'lucide:volume-2' : 'lucide:volume-x');
      audioBtn.title = audioEnabled ? 'Mute Audio' : 'Unmute Audio';
      if (audioEnabled) {
        getAudioContext();
        playMechanicalRelaySound('snap');
      }
    });
  }

  // Bind clicks across interactive elements
  const interactiveButtons = document.querySelectorAll(
    '.filter-btn, .theme-toggle-btn, .btn-calc, .btn-primary, .btn-secondary, .btn-project-detail, .modal-close-btn'
  );
  interactiveButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      playMechanicalRelaySound('snap');
    });
  });
}

/**
 * 2. Hardware-to-Code X-Ray Spotlight (Lithos Inspired)
 * - Tracks pointer over the Smart Farm preview card with lerp and dynamic radial masking
 */
function initXRaySpotlight() {
  const xray = document.getElementById('smartfarmXrayPreview');
  if (!xray) return;

  let mouseX = 50;
  let mouseY = 50;
  let currentX = 50;
  let currentY = 50;
  let isHovered = false;
  let animId = null;

  function update() {
    if (isHovered) {
      currentX += (mouseX - currentX) * 0.18;
      currentY += (mouseY - currentY) * 0.18;
    } else {
      currentX += (50 - currentX) * 0.08;
      currentY += (50 - currentY) * 0.08;
    }

    xray.style.setProperty('--xray-x', `${currentX.toFixed(2)}%`);
    xray.style.setProperty('--xray-y', `${currentY.toFixed(2)}%`);
    xray.style.setProperty('--lens-opacity', isHovered ? '1' : '0.45');

    animId = requestAnimationFrame(update);
  }

  xray.addEventListener('pointerenter', () => {
    isHovered = true;
    playMechanicalRelaySound('heavy');
    if (!animId) animId = requestAnimationFrame(update);
  });

  xray.addEventListener('pointermove', (e) => {
    const rect = xray.getBoundingClientRect();
    mouseX = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    mouseY = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
  });

  xray.addEventListener('pointerleave', () => {
    isHovered = false;
    mouseX = 50;
    mouseY = 50;
  });

  animId = requestAnimationFrame(update);
}

/**
 * 3. Hardware Pinout Turntable & Hotspots (Aperture Row Inspired)
 * - Interactive 3D perspective board with clickable GPIO pins and technical callout specs
 */
function initTurntablePinouts() {
  const stage = document.getElementById('turntableStage3D');
  const hotspots = document.querySelectorAll('.pinout-hotspot');
  const calloutTag = document.getElementById('pinoutCalloutTag');
  const calloutDesc = document.getElementById('pinoutCalloutDesc');
  const calloutHud = document.getElementById('pinoutCalloutHud');

  if (!stage) return;

  // 3D tilt tracking
  const container = document.getElementById('modalTurntable');
  if (container) {
    container.addEventListener('pointermove', (e) => {
      const rect = container.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      const rx = (-ny * 18).toFixed(2);
      const ry = (nx * 22).toFixed(2);
      stage.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg) translateZ(10px)`;
    });

    container.addEventListener('pointerleave', () => {
      stage.style.transform = 'rotateX(0deg) rotateY(0deg) translateZ(0px)';
    });
  }

  // Hotspot hover & click interaction
  let resetTimer = null;
  hotspots.forEach(pin => {
    function activatePin() {
      clearTimeout(resetTimer);
      const pinName = pin.getAttribute('data-pin') || '';
      const pinLabel = pin.getAttribute('data-label') || '';
      const pinDesc = pin.getAttribute('data-desc') || '';

      if (calloutTag) calloutTag.textContent = `${pinName} · ${pinLabel}`;
      if (calloutDesc) calloutDesc.textContent = pinDesc;
      if (calloutHud) calloutHud.classList.add('highlighted');

      playMechanicalRelaySound('heavy');
    }

    pin.addEventListener('pointerenter', activatePin);
    pin.addEventListener('click', activatePin);

    pin.addEventListener('pointerleave', () => {
      resetTimer = setTimeout(() => {
        if (calloutTag) calloutTag.textContent = 'PINOUT INSPECTOR';
        if (calloutDesc) calloutDesc.textContent = 'Hover หรือคลิกหมุด GPIO ด้านบนเพื่อดูวงจร';
        if (calloutHud) calloutHud.classList.remove('highlighted');
      }, 2000);
    });
  });
}

/**
 * 4. Live IoT Telemetry & Calibration Bench (Aperture Row "The Bench" Inspired)
 * - Oscilloscope waveform simulation, real-time live metrics jitter, and interactive ping test
 */
function initTelemetryBench() {
  const bench = document.getElementById('telemetry-bench');
  if (!bench) return;

  const scopeWavePath = document.getElementById('scopeWavePath');
  const scopeWaveGlow = document.getElementById('scopeWaveGlow');
  const latencyEl = document.getElementById('telemetryLatency');
  const packetsEl = document.getElementById('telemetryPackets');
  const freqEl = document.getElementById('scopeFreqVal');
  const jitterEl = document.getElementById('scopeJitterVal');
  const moistValEl = document.getElementById('gaugeMoistVal');
  const moistBarEl = document.getElementById('gaugeMoistBar');
  const btnPing = document.getElementById('btnSensorPing');
  const ackBadge = document.getElementById('telemetryAckBadge');

  let packetCount = 14820;
  let wavePhase = 0;
  let waveAmplitude = 36;
  let surgeFactor = 1;

  // Oscilloscope Continuous Waveform Animation
  function renderWave() {
    wavePhase += 0.08;
    const points = [];
    const width = 600;
    const height = 180;
    const midY = height / 2;
    const step = 15;

    for (let x = 0; x <= width; x += step) {
      const freq = 0.024;
      const y = midY + Math.sin(x * freq + wavePhase) * (waveAmplitude * surgeFactor)
                     + Math.cos(x * 0.05 + wavePhase * 1.5) * (8 * surgeFactor)
                     + (Math.random() - 0.5) * 2;
      points.push(`${x},${y.toFixed(1)}`);
    }

    const d = 'M' + points.join(' L');
    if (scopeWavePath) scopeWavePath.setAttribute('d', d);
    if (scopeWaveGlow) scopeWaveGlow.setAttribute('d', d);

    if (surgeFactor > 1) {
      surgeFactor -= 0.03;
      if (surgeFactor < 1) surgeFactor = 1;
    }

    requestAnimationFrame(renderWave);
  }
  renderWave();

  // Periodic Telemetry Jitter Stream
  setInterval(() => {
    packetCount += Math.floor(Math.random() * 3) + 1;
    if (packetsEl) packetsEl.textContent = packetCount.toLocaleString();

    if (latencyEl && (!btnPing || !btnPing.disabled)) {
      const lat = Math.floor(Math.random() * 5) + 12; // 12-16ms
      latencyEl.textContent = lat;
    }

    if (freqEl) {
      const freq = (100.0 + (Math.random() * 0.8 - 0.4)).toFixed(1);
      freqEl.textContent = `${freq} Hz`;
    }

    if (jitterEl) {
      const jit = (0.3 + Math.random() * 0.3).toFixed(1);
      jitterEl.textContent = `±${jit} ms`;
    }

    if (moistValEl && moistBarEl) {
      const moist = (68.2 + Math.random() * 0.6).toFixed(1);
      moistValEl.textContent = moist;
      moistBarEl.style.width = `${moist}%`;
    }
  }, 1600);

  // Sensor Ping Trigger Interaction
  if (btnPing) {
    btnPing.addEventListener('click', () => {
      playTelemetryPingSound();
      playMechanicalRelaySound('heavy');

      // Surge waveform
      surgeFactor = 2.4;

      // Drop ping latency and bump packets
      packetCount += 1;
      if (packetsEl) packetsEl.textContent = packetCount.toLocaleString();
      if (latencyEl) latencyEl.textContent = '9';

      btnPing.disabled = true;
      btnPing.style.opacity = '0.7';

      if (ackBadge) {
        ackBadge.textContent = '✓ ACK 200 OK (9ms) · SYNCHRONIZED';
        ackBadge.classList.add('acknowledged');
      }

      setTimeout(() => {
        btnPing.disabled = false;
        btnPing.style.opacity = '1';
        if (ackBadge) {
          ackBadge.textContent = 'STREAMING NORMAL';
          ackBadge.classList.remove('acknowledged');
        }
      }, 2400);
    });
  }
}

/**
 * 5. Holographic 3D Card Tilt & Specular Shine Physics
 * - Gives all cards dynamic specular glare and 3D gyro perspective
 */
function initCardHologramPhysics() {
  const cards = document.querySelectorAll('[data-card-hover]');
  cards.forEach(card => {
    // Cards inside the Stride 3D arc carousel have their transform + tilt driven by StrideProjectCarousel
    if (card.classList.contains('catalog-row-card')) return;
    card.addEventListener('pointermove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      card.style.setProperty('--card-x', `${x}px`);
      card.style.setProperty('--card-y', `${y}px`);

      // Gentle 3D gyro tilt
      const nx = (x / rect.width) * 2 - 1;
      const ny = (y / rect.height) * 2 - 1;
      const rx = (-ny * 7).toFixed(2);
      const ry = (nx * 7).toFixed(2);
      card.style.transform = `perspective(1000px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-5px) scale(1.015)`;
    });

    card.addEventListener('pointerleave', () => {
      card.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0px) scale(1)';
    });
  });
}

/**
 * 6. Particle Spark Burst Engine (Micro-Fireworks)
 * - Shoots crisp electric spark dots on user click for an ultra-tactile cyber feel
 */
function initSparkBurstEngine() {
  window.addEventListener('click', (e) => {
    // Only spawn if click wasn't on interactive inputs or form controls
    if (e.target.closest('input, textarea, select, label, option')) return;

    for (let i = 0; i < 8; i++) {
      const spark = document.createElement('div');
      spark.className = 'cyber-spark';
      const angle = (i / 8) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
      const dist = Math.random() * 50 + 20;
      const dx = Math.cos(angle) * dist;
      const dy = Math.sin(angle) * dist;
      spark.style.setProperty('--dx', `${dx.toFixed(1)}px`);
      spark.style.setProperty('--dy', `${dy.toFixed(1)}px`);
      spark.style.left = `${e.clientX}px`;
      spark.style.top = `${e.clientY}px`;
      document.body.appendChild(spark);
      setTimeout(() => spark.remove(), 600);
    }
  });
}

/* ==========================================================================
   Part 9: Aperture Row Rotating Lens Ring Stages & 9-Blade Iris Engine
   ========================================================================== */

/**
 * Shared math helpers for Aperture Row kinematics
 */
function dialClamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

/**
 * 1. Interactive 9-Blade Mechanical Aperture Iris in #about
 * - Smoothly opens/closes on scroll position and expands wide-open on hover
 */
function initAboutApertureIris() {
  const aboutEl = document.getElementById('about');
  const wrap = document.getElementById('aboutIrisWrap');
  const glow = document.getElementById('aboutIrisGlow');
  const bezelMarks = document.getElementById('aboutIrisBezelMarks');
  const bladesGroup = document.getElementById('aboutIrisBlades');
  const readoutEl = document.getElementById('aboutIrisReadout');
  if (!aboutEl || !wrap || !bezelMarks || !bladesGroup) return;

  const NS = 'http://www.w3.org/2000/svg';
  const IRIS_IR = 148;
  const bladeEls = [];
  const fStops = ['1.4', '2', '2.8', '4', '5.6', '8', '11', '16'];
  const stopLabels = ['16', '11', '8', '5.6', '4', '2.8', '2', '1.4'];

  // Build 48 CNC bezel ticks
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const major = i % 6 === 0;
    const r1 = 216;
    const r2 = major ? 202 : 208;
    const line = document.createElementNS(NS, 'line');
    line.setAttribute('x1', (230 + Math.cos(a) * r1).toFixed(2));
    line.setAttribute('y1', (230 + Math.sin(a) * r1).toFixed(2));
    line.setAttribute('x2', (230 + Math.cos(a) * r2).toFixed(2));
    line.setAttribute('y2', (230 + Math.sin(a) * r2).toFixed(2));
    line.setAttribute('stroke', major ? 'rgba(255,255,255,0.36)' : 'rgba(255,255,255,0.14)');
    line.setAttribute('stroke-width', major ? '1.5' : '1');
    bezelMarks.appendChild(line);
  }

  // Engraved f-stop numbers around bezel
  fStops.forEach((lbl, i) => {
    const deg = -140 + i * 24;
    const rad = (deg * Math.PI) / 180;
    const r = 172;
    const x = 230 + Math.cos(rad) * r;
    const y = 230 + Math.sin(rad) * r;
    const txt = document.createElementNS(NS, 'text');
    txt.setAttribute('x', x.toFixed(1));
    txt.setAttribute('y', y.toFixed(1));
    txt.setAttribute('fill', i === 0 ? '#ff4d6d' : 'rgba(238,240,243,0.58)');
    txt.setAttribute('font-family', 'Space Grotesk, Barlow Semi Condensed, sans-serif');
    txt.setAttribute('font-size', '12.5');
    txt.setAttribute('font-weight', '600');
    txt.setAttribute('text-anchor', 'middle');
    txt.setAttribute('dominant-baseline', 'central');
    txt.setAttribute('transform', `rotate(${deg + 90} ${x.toFixed(1)} ${y.toFixed(1)})`);
    txt.textContent = lbl;
    bezelMarks.appendChild(txt);
  });

  // 9 metallic chamfered aperture blades
  for (let k = 0; k < 9; k++) {
    const g = document.createElementNS(NS, 'g');
    const path = document.createElementNS(NS, 'path');
    path.setAttribute('d', 'M -240 0 L 240 0 L 240 240 L -240 240 Z');
    path.setAttribute('fill', k % 2 === 0 ? 'url(#aboutBladeGradA)' : 'url(#aboutBladeGradB)');

    const edge = document.createElementNS(NS, 'line');
    edge.setAttribute('x1', '-240');
    edge.setAttribute('y1', '0.6');
    edge.setAttribute('x2', '240');
    edge.setAttribute('y2', '0.6');
    edge.setAttribute('stroke', 'rgba(255,255,255,0.28)');
    edge.setAttribute('stroke-width', '1.2');

    g.appendChild(path);
    g.appendChild(edge);
    bladesGroup.appendChild(g);
    bladeEls.push(g);
  }

  let isVisible = false;
  let isHover = false;
  let irisOpen = 0.36;
  let lastReadout = '';
  let lastTime = performance.now();

  function applyTransform(openVal) {
    const ro = 14 + openVal * (IRIS_IR - 30);
    const twist = (1 - openVal) * 34;
    const counter = -twist * 1.6;

    for (let k = 0; k < 9; k++) {
      const angle = (k / 9) * 360 + twist;
      bladeEls[k].setAttribute(
        'transform',
        `rotate(${angle.toFixed(2)}) translate(0 ${ro.toFixed(2)}) rotate(${counter.toFixed(2)})`
      );
    }

    if (glow) {
      glow.style.transform = `scale(${(0.64 + openVal * 0.56).toFixed(3)})`;
      glow.style.opacity = (0.3 + openVal * 0.62).toFixed(3);
    }

    const idx = dialClamp(Math.round(openVal * (stopLabels.length - 1)), 0, stopLabels.length - 1);
    const nextTxt = isHover ? 'f/1.4 · WIDE OPEN · ID 68219010015' : `f/${stopLabels[idx]} · HOVER TO CALIBRATE`;
    if (readoutEl && nextTxt !== lastReadout) {
      lastReadout = nextTxt;
      readoutEl.textContent = nextTxt;
    }
  }

  wrap.addEventListener('pointerenter', () => {
    isHover = true;
    playMechanicalRelaySound('snap');
  });
  wrap.addEventListener('pointerleave', () => {
    isHover = false;
  });
  wrap.addEventListener('click', () => {
    isHover = !isHover;
    playMechanicalRelaySound('heavy');
  });

  if ('IntersectionObserver' in window) {
    const obs = new IntersectionObserver((entries) => {
      isVisible = entries[0].isIntersecting;
    }, { threshold: 0.05 });
    obs.observe(aboutEl);
  } else {
    isVisible = true;
  }

  applyTransform(irisOpen);

  function frame(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    if (isVisible) {
      const rect = aboutEl.getBoundingClientRect();
      const prog = dialClamp((window.innerHeight * 0.75 - rect.top) / (rect.height + window.innerHeight * 0.3), 0, 1);
      const target = isHover ? 1 : 0.14 + prog * 0.72;
      if (Math.abs(target - irisOpen) > 0.0008) {
        irisOpen += (target - irisOpen) * (1 - Math.exp(-dt * 9));
        applyTransform(irisOpen);
      }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

/**
 * 2. Portfolio Dev-Gear SVG Models (ESP32 boards, laptop, terminal, dashboards, devices)
 * - Each model shows what the skill / project really is, styled in the crimson studio palette
 */
function buildStudioModelSvg(modelId, uid) {
  const pcbId = `pcb_${uid}`;
  const aluId = `alu_${uid}`;
  const scrId = `scr_${uid}`;
  const areaId = `area_${uid}`;
  const domeId = `dome_${uid}`;
  const MONO = 'Consolas, &quot;JetBrains Mono&quot;, monospace';
  const SANS = '&quot;Space Grotesk&quot;, &quot;Prompt&quot;, sans-serif';

  const defs = `
    <defs>
      <linearGradient id="${pcbId}" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#1a1d2b"/>
        <stop offset="100%" stop-color="#0c0e16"/>
      </linearGradient>
      <linearGradient id="${aluId}" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#cfd4dc"/>
        <stop offset="45%" stop-color="#8d939e"/>
        <stop offset="100%" stop-color="#5c626d"/>
      </linearGradient>
      <linearGradient id="${scrId}" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#11131c"/>
        <stop offset="100%" stop-color="#07080d"/>
      </linearGradient>
      <linearGradient id="${areaId}" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="rgba(255,45,85,0.45)"/>
        <stop offset="100%" stop-color="rgba(255,45,85,0)"/>
      </linearGradient>
      <radialGradient id="${domeId}" cx="38%" cy="32%" r="70%">
        <stop offset="0%" stop-color="#ffffff"/>
        <stop offset="70%" stop-color="#d7dce4"/>
        <stop offset="100%" stop-color="#9aa3b2"/>
      </radialGradient>
    </defs>`;

  const pinRow = (x0, y, count, step) =>
    Array.from({ length: count }, (_, i) =>
      `<rect x="${x0 + i * step}" y="${y}" width="7" height="7" rx="1.2" fill="#0a0b0f" stroke="#f5b041" stroke-width="1.4"/>`
    ).join('');

  const browserBar = (x, y, w, url) => `
    <rect x="${x}" y="${y}" width="${w}" height="16" fill="#1b1d27"/>
    <circle cx="${x + 9}" cy="${y + 8}" r="2.6" fill="#ff5f57"/>
    <circle cx="${x + 17}" cy="${y + 8}" r="2.6" fill="#febc2e"/>
    <circle cx="${x + 25}" cy="${y + 8}" r="2.6" fill="#28c840"/>
    <rect x="${x + 36}" y="${y + 3.5}" width="${w - 48}" height="9" rx="4.5" fill="#0d0f16"/>
    <text x="${x + 42}" y="${y + 10.6}" fill="#94a3b8" font-family="${MONO}" font-size="6.5">${url}</text>`;

  switch (modelId) {
    /* ---------- SKILLS ---------- */
    case 'iot':
      // ESP32 DevKit board, top-down
      return `<svg viewBox="0 0 360 242" aria-hidden="true">${defs}
        <rect x="26" y="104" width="26" height="34" rx="4" fill="url(#${aluId})"/>
        <rect x="31" y="113" width="16" height="16" rx="2" fill="#2a2d36"/>
        <rect x="40" y="52" width="282" height="138" rx="12" fill="url(#${pcbId})" stroke="#2c3346" stroke-width="1.5"/>
        <g stroke="rgba(245,176,65,0.32)" stroke-width="1.6" fill="none">
          <path d="M60 121 H100 V100 H140"/><path d="M60 131 H112 V150 H190"/>
          <path d="M160 80 V96 H196"/><path d="M160 162 V146 H196"/>
        </g>
        ${pinRow(58, 61, 19, 13.5)}
        ${pinRow(58, 174, 19, 13.5)}
        <rect x="66" y="88" width="26" height="18" rx="3" fill="#20232d" stroke="#3b4152"/>
        <circle cx="79" cy="97" r="5" fill="#0d0e13"/>
        <text x="79" y="117" fill="#6b7280" font-family="${MONO}" font-size="7" text-anchor="middle">EN</text>
        <rect x="66" y="136" width="26" height="18" rx="3" fill="#20232d" stroke="#3b4152"/>
        <circle cx="79" cy="145" r="5" fill="#0d0e13"/>
        <text x="79" y="165" fill="#6b7280" font-family="${MONO}" font-size="7" text-anchor="middle">BOOT</text>
        <rect x="112" y="104" width="34" height="34" rx="3" fill="#0b0c10" stroke="#3b4152"/>
        <text x="129" y="124" fill="#9ca3af" font-family="${MONO}" font-size="6.5" text-anchor="middle">CP2102</text>
        <circle cx="166" cy="96" r="4" fill="#ff2d55"><animate attributeName="opacity" values="1;0.35;1" dur="1.6s" repeatCount="indefinite"/></circle>
        <circle cx="166" cy="96" r="9" fill="rgba(255,45,85,0.25)"/>
        <rect x="190" y="76" width="118" height="90" rx="5" fill="#0b0c10" stroke="#3b4152"/>
        <rect x="196" y="82" width="78" height="78" rx="3" fill="url(#${aluId})"/>
        <text x="235" y="114" fill="#1f2937" font-family="${SANS}" font-size="13" font-weight="700" text-anchor="middle">ESP32</text>
        <text x="235" y="128" fill="#374151" font-family="${MONO}" font-size="7" text-anchor="middle">WROOM-32</text>
        <text x="235" y="140" fill="#4b5563" font-family="${MONO}" font-size="6" text-anchor="middle">WiFi · BLE · 240MHz</text>
        <path d="M280 86 h20 v8 h-20 v8 h20 v8 h-20 v8 h20 v8 h-20 v8 h20" fill="none" stroke="#f5b041" stroke-width="2"/>
        <text x="58" y="210" fill="#ff4d6d" font-family="${MONO}" font-size="9" font-weight="700" letter-spacing="1.5">ESP32-DEVKIT · IOT</text>
      </svg>`;

    case 'web':
      // Open laptop with portfolio code
      return `<svg viewBox="0 0 360 242" aria-hidden="true">${defs}
        <rect x="68" y="16" width="224" height="158" rx="11" fill="#17181f" stroke="#2c2e38" stroke-width="1.5"/>
        <rect x="78" y="26" width="204" height="138" rx="4" fill="url(#${scrId})"/>
        ${browserBar(78, 26, 204, 'pongsakorn.dev')}
        <rect x="90" y="52" width="78" height="9" rx="2" fill="#ff2d55"/>
        <rect x="90" y="66" width="120" height="5" rx="2" fill="#475569"/>
        <g font-family="${MONO}" font-size="7.5">
          <text x="90" y="88" fill="#ff4d6d">&lt;section</text><text x="132" y="88" fill="#38bdf8">id=</text><text x="148" y="88" fill="#fbbf24">"hero"</text><text x="180" y="88" fill="#ff4d6d">&gt;</text>
          <text x="98" y="100" fill="#c084fc">const</text><text x="124" y="100" fill="#e2e8f0">app = </text><text x="152" y="100" fill="#38bdf8">init</text><text x="168" y="100" fill="#e2e8f0">();</text>
          <text x="98" y="112" fill="#34d399">fetch</text><text x="124" y="112" fill="#e2e8f0">(</text><text x="129" y="112" fill="#fbbf24">'/api/projects'</text><text x="200" y="112" fill="#e2e8f0">)</text>
          <text x="90" y="124" fill="#ff4d6d">&lt;/section&gt;</text>
        </g>
        <rect x="222" y="80" width="48" height="56" rx="5" fill="#141722" stroke="rgba(255,45,85,0.4)"/>
        <rect x="228" y="86" width="36" height="22" rx="3" fill="rgba(255,45,85,0.25)"/>
        <rect x="228" y="113" width="28" height="4" rx="2" fill="#64748b"/>
        <rect x="228" y="121" width="20" height="4" rx="2" fill="#64748b"/>
        <rect x="90" y="140" width="46" height="12" rx="6" fill="#ff2d55"/>
        <path d="M30 174 H330 L346 194 Q348 200 340 200 H20 Q12 200 14 194 Z" fill="url(#${aluId})"/>
        <rect x="156" y="174" width="48" height="5" rx="2.5" fill="#4b5160"/>
        <rect x="14" y="200" width="332" height="4" rx="2" fill="#3f444f"/>
      </svg>`;

    case 'sys':
      // Linux terminal with git workflow
      return `<svg viewBox="0 0 360 242" aria-hidden="true">${defs}
        <rect x="40" y="24" width="280" height="194" rx="12" fill="#0a0d12" stroke="rgba(52,211,153,0.35)" stroke-width="1.5"/>
        <rect x="40" y="24" width="280" height="26" rx="12" fill="#151a23"/>
        <rect x="40" y="40" width="280" height="10" fill="#151a23"/>
        <circle cx="56" cy="37" r="4" fill="#ff5f57"/><circle cx="69" cy="37" r="4" fill="#febc2e"/><circle cx="82" cy="37" r="4" fill="#28c840"/>
        <text x="180" y="41" fill="#94a3b8" font-family="${MONO}" font-size="9" text-anchor="middle">kitt@ubuntu: ~/portfolio</text>
        <g font-family="${MONO}" font-size="10.5">
          <text x="56" y="74"><tspan fill="#34d399">$</tspan><tspan fill="#e2e8f0"> git status</tspan></text>
          <text x="56" y="92" fill="#64748b">On branch main · working tree clean</text>
          <text x="56" y="114"><tspan fill="#34d399">$</tspan><tspan fill="#e2e8f0"> git push origin main</tspan></text>
          <text x="56" y="132" fill="#64748b">Writing objects: 100% (24/24) done</text>
          <text x="56" y="154"><tspan fill="#34d399">$</tspan><tspan fill="#e2e8f0"> sudo systemctl status nginx</tspan></text>
          <text x="56" y="172"><tspan fill="#34d399">●</tspan><tspan fill="#a7f3d0"> active (running)</tspan></text>
          <text x="56" y="196"><tspan fill="#34d399">$</tspan><tspan fill="#e2e8f0"> </tspan></text>
        </g>
        <rect x="72" y="186" width="8" height="13" fill="#34d399"><animate attributeName="opacity" values="1;0;1" dur="1s" repeatCount="indefinite"/></rect>
        <rect x="250" y="160" width="56" height="44" rx="6" fill="#141922" stroke="rgba(255,45,85,0.5)"/>
        <text x="278" y="179" fill="#ff4d6d" font-family="${MONO}" font-size="9" font-weight="700" text-anchor="middle">GIT</text>
        <text x="278" y="193" fill="#94a3b8" font-family="${MONO}" font-size="7" text-anchor="middle">main ✔</text>
      </svg>`;

    case 'telemetry':
      // Live MQTT monitoring dashboard tablet
      return `<svg viewBox="0 0 360 242" aria-hidden="true">${defs}
        <rect x="30" y="22" width="300" height="196" rx="16" fill="#15161d" stroke="#2c2e38" stroke-width="1.5"/>
        <rect x="40" y="32" width="280" height="176" rx="9" fill="url(#${scrId})"/>
        <circle cx="54" cy="46" r="3.5" fill="#34d399"><animate attributeName="opacity" values="1;0.3;1" dur="1.2s" repeatCount="indefinite"/></circle>
        <text x="63" y="49" fill="#e2e8f0" font-family="${MONO}" font-size="8.5" font-weight="700">MQTT · LIVE TELEMETRY</text>
        <text x="306" y="49" fill="#64748b" font-family="${MONO}" font-size="7.5" text-anchor="end">QoS 1 · TLS</text>
        <g stroke="rgba(255,255,255,0.06)">
          <line x1="52" y1="80" x2="216" y2="80"/><line x1="52" y1="104" x2="216" y2="104"/>
          <line x1="52" y1="128" x2="216" y2="128"/><line x1="52" y1="152" x2="216" y2="152"/>
        </g>
        <path d="M52 140 L72 126 L92 132 L112 104 L132 112 L152 88 L172 98 L192 76 L216 84 L216 160 L52 160 Z" fill="url(#${areaId})"/>
        <polyline points="52,140 72,126 92,132 112,104 132,112 152,88 172,98 192,76 216,84" fill="none" stroke="#ff2d55" stroke-width="2.4" stroke-linejoin="round"/>
        <circle cx="216" cy="84" r="4" fill="#ff2d55"/>
        <rect x="228" y="64" width="80" height="46" rx="7" fill="#11141d" stroke="rgba(56,189,248,0.3)"/>
        <text x="236" y="80" fill="#64748b" font-family="${MONO}" font-size="7">SOIL</text>
        <text x="236" y="100" fill="#38bdf8" font-family="${SANS}" font-size="17" font-weight="700">68.5%</text>
        <rect x="228" y="116" width="80" height="46" rx="7" fill="#11141d" stroke="rgba(255,45,85,0.3)"/>
        <text x="236" y="132" fill="#64748b" font-family="${MONO}" font-size="7">TEMP</text>
        <text x="236" y="152" fill="#ff4d6d" font-family="${SANS}" font-size="17" font-weight="700">29.4°C</text>
        <g fill="#2a2f3d">
          <rect x="52" y="176" width="12" height="20" rx="2"/><rect x="70" y="170" width="12" height="26" rx="2"/>
          <rect x="88" y="180" width="12" height="16" rx="2"/><rect x="106" y="166" width="12" height="30" rx="2" fill="#ff2d55"/>
          <rect x="124" y="174" width="12" height="22" rx="2"/><rect x="142" y="178" width="12" height="18" rx="2"/>
        </g>
        <text x="308" y="194" fill="#34d399" font-family="${MONO}" font-size="8" text-anchor="end">LATENCY 14ms</text>
      </svg>`;

    /* ---------- PROJECTS ---------- */
    case 'smartfarm':
      // Plant pot + soil sensor + ESP32 OLED + water pump
      return `<svg viewBox="0 0 360 242" aria-hidden="true">${defs}
        <path d="M118 128 C110 96 92 82 70 78 C78 100 92 116 118 128 Z" fill="#10b981"/>
        <path d="M122 126 C128 90 150 70 176 66 C166 94 148 114 122 126 Z" fill="#059669"/>
        <path d="M120 130 C116 104 120 84 128 62" fill="none" stroke="#047857" stroke-width="3"/>
        <path d="M126 92 C138 84 150 82 160 84" fill="none" stroke="#065f46" stroke-width="1.4"/>
        <rect x="144" y="94" width="24" height="20" rx="3" fill="#1e2433" stroke="#475569"/>
        <rect x="148" y="112" width="5" height="34" rx="2" fill="#f5b041"/>
        <rect x="159" y="112" width="5" height="34" rx="2" fill="#f5b041"/>
        <path d="M168 102 C200 100 200 70 222 72" fill="none" stroke="#ff2d55" stroke-width="2.4"/>
        <rect x="62" y="126" width="120" height="16" rx="5" fill="#9a3412"/>
        <path d="M68 140 H176 L164 214 Q163 220 156 220 H88 Q81 220 80 214 Z" fill="#7c2d12"/>
        <rect x="68" y="128" width="108" height="6" rx="3" fill="#2b1a12"/>
        <rect x="212" y="52" width="124" height="96" rx="10" fill="url(#${pcbId})" stroke="#2c3346" stroke-width="1.5"/>
        ${pinRow(222, 58, 8, 13.5)}
        <rect x="224" y="74" width="66" height="40" rx="4" fill="#020617" stroke="#38bdf8" stroke-width="1"/>
        <text x="232" y="90" fill="#38bdf8" font-family="${MONO}" font-size="8">SOIL 68%</text>
        <text x="232" y="104" fill="#34d399" font-family="${MONO}" font-size="8">PUMP AUTO</text>
        <rect x="298" y="78" width="28" height="30" rx="3" fill="url(#${aluId})"/>
        <text x="312" y="96" fill="#1f2937" font-family="${MONO}" font-size="6" font-weight="700" text-anchor="middle">ESP32</text>
        <circle cx="232" cy="130" r="3.5" fill="#34d399"><animate attributeName="opacity" values="1;0.3;1" dur="1.4s" repeatCount="indefinite"/></circle>
        <text x="242" y="133" fill="#94a3b8" font-family="${MONO}" font-size="7">WiFi · Dashboard</text>
        <rect x="236" y="168" width="78" height="40" rx="8" fill="#101521" stroke="rgba(56,189,248,0.4)"/>
        <text x="275" y="186" fill="#e2e8f0" font-family="${MONO}" font-size="8" font-weight="700" text-anchor="middle">WATER PUMP</text>
        <text x="275" y="199" fill="#34d399" font-family="${MONO}" font-size="7.5" text-anchor="middle">● ON</text>
        <path d="M236 188 C206 188 196 150 178 132" fill="none" stroke="#38bdf8" stroke-width="2.4" stroke-dasharray="5 4">
          <animate attributeName="stroke-dashoffset" values="18;0" dur="0.8s" repeatCount="indefinite"/>
        </path>
        <path d="M184 118 C188 124 190 128 186 132 C182 135 177 132 178 127 C179 124 182 121 184 118 Z" fill="#38bdf8"/>
      </svg>`;

    case 'itacademy':
      // Desktop monitor showing the IT Academy website
      return `<svg viewBox="0 0 360 242" aria-hidden="true">${defs}
        <rect x="44" y="14" width="272" height="172" rx="11" fill="#16171e" stroke="#2c2e38" stroke-width="1.5"/>
        <rect x="52" y="22" width="256" height="154" rx="4" fill="url(#${scrId})"/>
        ${browserBar(52, 22, 256, 'it-academy-online.vercel.app')}
        <text x="64" y="54" fill="#ff4d6d" font-family="${SANS}" font-size="10" font-weight="700" letter-spacing="1">IT ACADEMY</text>
        <g fill="#64748b"><rect x="196" y="47" width="22" height="5" rx="2"/><rect x="224" y="47" width="22" height="5" rx="2"/><rect x="252" y="47" width="22" height="5" rx="2"/></g>
        <rect x="280" y="44" width="20" height="11" rx="5.5" fill="rgba(52,211,153,0.2)" stroke="#34d399" stroke-width="0.8"/>
        <text x="290" y="52" fill="#34d399" font-family="${MONO}" font-size="5.5" text-anchor="middle">LIVE</text>
        <text x="64" y="76" fill="#f8fafc" font-family="${SANS}" font-size="13" font-weight="700">Learn IT · Start Today</text>
        <rect x="64" y="82" width="112" height="4" rx="2" fill="#475569"/>
        <g font-family="${MONO}" font-size="7" font-weight="700">
          <rect x="64" y="98" width="72" height="62" rx="6" fill="#121726" stroke="rgba(255,45,85,0.4)"/>
          <rect x="64" y="98" width="72" height="5" rx="2" fill="#ff2d55"/>
          <text x="72" y="122" fill="#ff4d6d">IoT</text><rect x="72" y="130" width="52" height="4" rx="2" fill="#334155"/><rect x="72" y="139" width="36" height="4" rx="2" fill="#334155"/>
          <rect x="144" y="98" width="72" height="62" rx="6" fill="#121726" stroke="rgba(56,189,248,0.4)"/>
          <rect x="144" y="98" width="72" height="5" rx="2" fill="#38bdf8"/>
          <text x="152" y="122" fill="#38bdf8">NETWORK</text><rect x="152" y="130" width="52" height="4" rx="2" fill="#334155"/><rect x="152" y="139" width="36" height="4" rx="2" fill="#334155"/>
          <rect x="224" y="98" width="72" height="62" rx="6" fill="#121726" stroke="rgba(52,211,153,0.4)"/>
          <rect x="224" y="98" width="72" height="5" rx="2" fill="#34d399"/>
          <text x="232" y="122" fill="#34d399">WEB APP</text><rect x="232" y="130" width="52" height="4" rx="2" fill="#334155"/><rect x="232" y="139" width="36" height="4" rx="2" fill="#334155"/>
        </g>
        <path d="M166 186 H194 L198 210 H162 Z" fill="url(#${aluId})"/>
        <rect x="122" y="208" width="116" height="10" rx="5" fill="url(#${aluId})"/>
      </svg>`;

    case 'smartdetect':
      // HC-SR501 PIR sensor module with detection waves + alert
      return `<svg viewBox="0 0 360 242" aria-hidden="true">${defs}
        <g fill="none" stroke="#ff2d55" stroke-width="2" stroke-linecap="round">
          <path d="M104 92 Q86 121 104 150" opacity="0.85"/>
          <path d="M88 78 Q62 121 88 164" opacity="0.55"/>
          <path d="M72 64 Q38 121 72 178" opacity="0.28"/>
        </g>
        <rect x="116" y="58" width="128" height="128" rx="9" fill="#0f3a2c" stroke="#1f6f52" stroke-width="1.5"/>
        <circle cx="128" cy="70" r="3" fill="#0a0b0f" stroke="#9ca3af"/><circle cx="232" cy="70" r="3" fill="#0a0b0f" stroke="#9ca3af"/>
        <circle cx="128" cy="174" r="3" fill="#0a0b0f" stroke="#9ca3af"/><circle cx="232" cy="174" r="3" fill="#0a0b0f" stroke="#9ca3af"/>
        <circle cx="180" cy="118" r="50" fill="url(#${domeId})" stroke="#94a3b8" stroke-width="1.2"/>
        <g fill="none" stroke="rgba(71,85,105,0.35)" stroke-width="1">
          <circle cx="180" cy="118" r="36"/><circle cx="180" cy="118" r="22"/>
          <line x1="130" y1="118" x2="230" y2="118"/><line x1="180" y1="68" x2="180" y2="168"/>
          <line x1="145" y1="83" x2="215" y2="153"/><line x1="215" y1="83" x2="145" y2="153"/>
        </g>
        <ellipse cx="164" cy="98" rx="12" ry="7" transform="rotate(-30 164 98)" fill="rgba(255,255,255,0.75)"/>
        ${pinRow(162, 192, 3, 14)}
        <text x="180" y="214" fill="#64748b" font-family="${MONO}" font-size="7" text-anchor="middle">VCC · OUT · GND</text>
        <rect x="256" y="66" width="92" height="52" rx="9" fill="#1a0b11" stroke="#ff2d55" stroke-width="1.4"/>
        <text x="266" y="86" fill="#ff4d6d" font-family="${MONO}" font-size="9" font-weight="700">⚠ MOTION</text>
        <text x="266" y="101" fill="#94a3b8" font-family="${MONO}" font-size="7">MQTT → Mobile</text>
        <text x="266" y="111" fill="#64748b" font-family="${MONO}" font-size="6.5">just now</text>
        <circle cx="338" cy="76" r="4" fill="#ff2d55"><animate attributeName="opacity" values="1;0.2;1" dur="0.9s" repeatCount="indefinite"/></circle>
        <rect x="256" y="128" width="92" height="30" rx="8" fill="#0f141f" stroke="rgba(52,211,153,0.4)"/>
        <text x="266" y="147" fill="#34d399" font-family="${MONO}" font-size="7.5">ARMED · 24/7</text>
      </svg>`;

    case 'bloompetal':
    default:
      // Smartphone flower shop UI + cart card
      return `<svg viewBox="0 0 360 242" aria-hidden="true">${defs}
        <g transform="rotate(-6 70 120)">
          <rect x="22" y="78" width="88" height="62" rx="9" fill="#15161d" stroke="#2c2e38"/>
          <text x="32" y="100" fill="#fbbf24" font-family="${SANS}" font-size="11" font-weight="700">★ 4.9</text>
          <text x="32" y="114" fill="#94a3b8" font-family="${MONO}" font-size="7">1,240 reviews</text>
          <rect x="32" y="122" width="58" height="5" rx="2.5" fill="#334155"/>
        </g>
        <rect x="128" y="6" width="104" height="230" rx="19" fill="#121318" stroke="#2c2e38" stroke-width="1.5"/>
        <rect x="134" y="12" width="92" height="218" rx="14" fill="#17090f"/>
        <rect x="164" y="16" width="32" height="7" rx="3.5" fill="#0a0b0f"/>
        <text x="142" y="40" fill="#fda4af" font-family="${SANS}" font-size="9" font-weight="700">Bloom&amp;Petal</text>
        <path d="M204 32 h3 l2 8 h9 l2-6 h-12" fill="none" stroke="#f8fafc" stroke-width="1.4" stroke-linecap="round"/>
        <circle cx="219" cy="31" r="4.5" fill="#ff2d55"/><text x="219" y="33.5" fill="#fff" font-family="${SANS}" font-size="6" font-weight="700" text-anchor="middle">2</text>
        <rect x="142" y="48" width="76" height="76" rx="9" fill="#2a0f19"/>
        <path d="M180 112 V92" stroke="#10b981" stroke-width="2.4"/>
        <ellipse cx="172" cy="104" rx="7" ry="3.5" transform="rotate(-30 172 104)" fill="#10b981"/>
        <g fill="#ff4d6d">
          <circle cx="180" cy="70" r="8"/><circle cx="191" cy="78" r="8"/><circle cx="187" cy="90" r="8"/>
          <circle cx="173" cy="90" r="8"/><circle cx="169" cy="78" r="8"/>
        </g>
        <circle cx="180" cy="81" r="6" fill="#fbbf24"/>
        <text x="142" y="140" fill="#f8fafc" font-family="${SANS}" font-size="9" font-weight="700">Rose Bouquet</text>
        <text x="142" y="154" fill="#ff4d6d" font-family="${SANS}" font-size="10" font-weight="700">฿590</text>
        <rect x="142" y="164" width="76" height="20" rx="10" fill="#ff2d55"/>
        <text x="180" y="177" fill="#ffffff" font-family="${SANS}" font-size="7.5" font-weight="700" text-anchor="middle">ADD TO CART</text>
        <g fill="#2a0f19"><rect x="142" y="192" width="22" height="22" rx="5"/><rect x="169" y="192" width="22" height="22" rx="5"/><rect x="196" y="192" width="22" height="22" rx="5"/></g>
        <circle cx="153" cy="203" r="5" fill="#f9a8d4"/><circle cx="180" cy="203" r="5" fill="#fde68a"/><circle cx="207" cy="203" r="5" fill="#c4b5fd"/>
        <g transform="rotate(5 296 120)">
          <rect x="248" y="70" width="96" height="98" rx="10" fill="#15161d" stroke="rgba(255,45,85,0.45)"/>
          <text x="258" y="90" fill="#e2e8f0" font-family="${MONO}" font-size="8" font-weight="700">CART · 2</text>
          <rect x="258" y="98" width="76" height="4" rx="2" fill="#334155"/>
          <rect x="258" y="108" width="56" height="4" rx="2" fill="#334155"/>
          <text x="258" y="132" fill="#94a3b8" font-family="${MONO}" font-size="7">Total</text>
          <text x="334" y="132" fill="#ff4d6d" font-family="${SANS}" font-size="10" font-weight="700" text-anchor="end">฿1,180</text>
          <rect x="258" y="142" width="76" height="16" rx="8" fill="rgba(255,45,85,0.2)" stroke="#ff2d55" stroke-width="0.8"/>
          <text x="296" y="153" fill="#ff4d6d" font-family="${MONO}" font-size="7" font-weight="700" text-anchor="middle">CHECKOUT</text>
        </g>
      </svg>`;
  }
}

/**
 * 3. Orbiting Floating Mini Hardware Props (Spring Physics)
 */
function buildPropAccessorySvg(propType) {
  const styles = {
    chip: `<svg viewBox="0 0 64 64"><rect x="14" y="14" width="36" height="36" rx="6" fill="#181a22" stroke="#f59e0b" stroke-width="2.2"/><rect x="22" y="22" width="20" height="20" rx="2" fill="#e11d48"/><path d="M20 8v6M32 8v6M44 8v6M20 50v6M32 50v6M44 50v6M8 20h6M8 32h6M8 44h6M50 20h6M50 32h6M50 44h6" stroke="#fbbf24" stroke-width="2.5" stroke-linecap="round"/></svg>`,
    probe: `<svg viewBox="0 0 64 64"><rect x="20" y="10" width="24" height="16" rx="4" fill="#1e293b" stroke="#38bdf8" stroke-width="2"/><path d="M25 26v28M39 26v28" stroke="#f59e0b" stroke-width="4" stroke-linecap="round"/><circle cx="32" cy="18" r="3" fill="#10b981"/></svg>`,
    relay: `<svg viewBox="0 0 64 64"><rect x="12" y="14" width="40" height="36" rx="5" fill="#0284c7" stroke="#bae6fd" stroke-width="2"/><rect x="18" y="22" width="28" height="18" rx="2" fill="#0f172a"/><circle cx="24" cy="31" r="3" fill="#ff2d55"/><circle cx="40" cy="31" r="3" fill="#10b981"/></svg>`,
    oled: `<svg viewBox="0 0 64 64"><rect x="10" y="14" width="44" height="36" rx="4" fill="#111827" stroke="#9ca3af" stroke-width="2"/><rect x="14" y="20" width="36" height="24" rx="2" fill="#020617" stroke="#38bdf8" stroke-width="1.2"/><text x="32" y="35" fill="#38bdf8" font-size="9" font-family="monospace" text-anchor="middle">68.5%</text></svg>`,
    html: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="24" fill="#161822" stroke="#ff4d6d" stroke-width="2.2"/><text x="32" y="37" fill="#ffffff" font-size="18" font-weight="bold" font-family="monospace" text-anchor="middle">&lt;/&gt;</text></svg>`,
    js: `<svg viewBox="0 0 64 64"><rect x="12" y="12" width="40" height="40" rx="8" fill="#f59e0b"/><text x="38" y="44" fill="#090a0f" font-size="20" font-weight="900" font-family="sans-serif" text-anchor="middle">JS</text></svg>`,
    php: `<svg viewBox="0 0 64 64"><ellipse cx="32" cy="32" rx="26" ry="18" fill="#312e81" stroke="#a5b4fc" stroke-width="2"/><text x="32" y="37" fill="#ffffff" font-size="14" font-weight="bold" font-family="monospace" text-anchor="middle">API</text></svg>`,
    ui: `<svg viewBox="0 0 64 64"><rect x="10" y="14" width="44" height="36" rx="6" fill="#1e1b2e" stroke="#e11d48" stroke-width="2"/><rect x="16" y="20" width="14" height="24" rx="2" fill="#ff2d55" opacity="0.8"/><rect x="34" y="20" width="14" height="10" rx="2" fill="#38bdf8"/><rect x="34" y="34" width="14" height="10" rx="2" fill="#cbd5e1"/></svg>`,
    term: `<svg viewBox="0 0 64 64"><rect x="10" y="14" width="44" height="36" rx="6" fill="#090d16" stroke="#10b981" stroke-width="2"/><text x="32" y="37" fill="#34d399" font-size="16" font-weight="bold" font-family="monospace" text-anchor="middle">&gt;_</text></svg>`,
    git: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="24" fill="#181920" stroke="#e11d48" stroke-width="2"/><circle cx="24" cy="22" r="4" fill="#ff4d6d"/><circle cx="24" cy="42" r="4" fill="#38bdf8"/><circle cx="40" cy="32" r="4" fill="#10b981"/><path d="M24 26v12M24 26c6 0 12 2 12 6" stroke="#e2e8f0" stroke-width="2" fill="none"/></svg>`,
    usb: `<svg viewBox="0 0 64 64"><rect x="18" y="8" width="28" height="18" rx="4" fill="#cbd5e1" stroke="#475569" stroke-width="1.8"/><rect x="24" y="13" width="5" height="6" rx="1" fill="#1e293b"/><rect x="35" y="13" width="5" height="6" rx="1" fill="#1e293b"/><rect x="14" y="25" width="36" height="26" rx="6" fill="#161822" stroke="#e11d48" stroke-width="2"/><text x="32" y="41" fill="#f8fafc" font-size="9" font-weight="bold" font-family="monospace" text-anchor="middle">USB-C</text><rect x="28" y="51" width="8" height="7" rx="2" fill="#64748b"/></svg>`,
    cloud: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="24" fill="#0f172a" stroke="#38bdf8" stroke-width="2"/><text x="32" y="36" fill="#38bdf8" font-size="11" font-weight="bold" font-family="monospace" text-anchor="middle">TLS</text></svg>`,
    wave: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="24" fill="#071310" stroke="#10b981" stroke-width="2"/><path d="M14 32 Q23 16 32 32 T50 32" stroke="#ff2d55" stroke-width="3" fill="none"/></svg>`,
    pir: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="22" fill="#e2e8f0" stroke="#475569" stroke-width="2.5"/><polygon points="32,14 48,32 32,50 16,32" fill="none" stroke="#64748b" stroke-width="1.5"/><circle cx="32" cy="32" r="6" fill="#e11d48"/></svg>`,
    cart: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="24" fill="#2b0813" stroke="#ff4d6d" stroke-width="2"/><path d="M20 22h4l3 16h14l3-12H26" stroke="#ffffff" stroke-width="2.2" fill="none" stroke-linecap="round"/></svg>`
  };
  return styles[propType] || styles.chip;
}

/**
 * 4. Reusable ApertureDialStage (Rotating Machined Lens Ring Carousel Engine)
 */
class ApertureDialStage {
  constructor(config) {
    this.stage = document.getElementById(config.stageId);
    if (!this.stage) return;

    this.items = config.items || [];
    this.allItems = this.items.slice();
    this.band1Text = config.band1Text || 'PONGSAKORN · DEVELOPER SHOWCASE · ';
    this.band2Text = config.band2Text || '∞ · 1.4 · 2 · 2.8 · 4 · 5.6 · 8 · 11 · ';
    this.pillLabel = config.pillLabel || 'VIEW DETAILS';
    this.onActiveChange = config.onActiveChange || null;
    this.onActiveItemClick = config.onActiveItemClick || null;
    this.quickTabsSelector = config.quickTabsSelector || null;

    this.discCanvas = this.stage.querySelector('.dial-disc-canvas');
    this.ringCanvas = this.stage.querySelector('.dial-ring-canvas');
    this.discCtx = this.discCanvas.getContext('2d');
    this.ringCtx = this.ringCanvas.getContext('2d');
    this.itemsWrap = this.stage.querySelector('.dial-ring-items');
    this.indexMark = this.stage.querySelector('.dial-index-mark');
    this.indexReadout = this.stage.querySelector('.dial-index-readout');
    this.copyIdxCur = this.stage.querySelector('.dial-idx-cur');
    this.copyIdxTotal = this.stage.querySelector('.dial-idx-total');
    this.barFill = this.stage.querySelector('.dial-bar-fill');
    this.copyTitle = this.stage.querySelector('.dial-copy-title');
    this.copySub = this.stage.querySelector('.dial-copy-sub');
    this.copyDesc = this.stage.querySelector('.dial-copy-desc');
    this.copyChips = this.stage.querySelector('.dial-copy-chips');
    this.copyControls = this.stage.querySelector('.dial-copy-controls');
    this.pagerEl = this.stage.querySelector('.dial-pager');
    this.prevBtn = this.stage.querySelector('.dial-prev-btn');
    this.nextBtn = this.stage.querySelector('.dial-next-btn');

    this.G = { W: 900, H: 580, DPR: 1, R: 1200, CX: 550, CY: 1350, RI: 1020, IW: 310, IH: 208, DELTA: 0.44, visHalfSpan: 0.55 };
    this.targetPos = 0;
    this.posS = -0.75; // Initial calibration spin-in when revealed
    this.prevPosS = -0.75;
    this.velS = 0;
    this.activeIdx = 0;
    this.lastDrawnRot = NaN;
    this.isVisible = true;
    this.isDragging = false;
    this.dragMoved = false;
    this.dragMovedRecently = false;
    this.swapTimer = null;
    this.scrambleRaf = null;

    this.buildDomNodes();
    this.bindEvents();
    this.recalcLayout();
    this.populateCopyInstant(0);
    this.startLoop();
  }

  buildDomNodes() {
    this.itemsWrap.innerHTML = '';
    this.pagerEl.innerHTML = '';
    this.nodes = [];
    this.pagerDots = [];

    this.allItems.forEach((itemData, idx) => {
      const itemEl = document.createElement('div');
      itemEl.className = 'cam-item' + (idx === 0 ? ' is-active' : '');
      itemEl.dataset.itemIdx = String(idx);

      const accStates = (itemData.props || []).map(([propType, x, y, rotDeg, size], j) => {
        const wrap = document.createElement('div');
        wrap.className = 'cam-acc';
        wrap.innerHTML = buildPropAccessorySvg(propType);
        itemEl.appendChild(wrap);
        const sign = ((idx + j) % 2 === 0 ? 1 : -1) * (0.65 + ((idx * 5 + j * 11) % 9) * 0.05);
        return {
          el: wrap, x, y, rot: rotDeg, size,
          stiff: 92 - 12 * j, damp: 13,
          s: idx === 0 ? 1 : 0, sv: 0,
          rnd: sign, phase: idx * 1.6 + j * 2.1
        };
      });

      const body = document.createElement('div');
      body.className = 'cam-body';

      const visual = document.createElement('div');
      visual.className = 'studio-model-visual';
      visual.innerHTML = buildStudioModelSvg(itemData.modelId, `${this.stage.id}_${itemData.id}`);

      const reticle = document.createElement('div');
      reticle.className = 'reticle';
      reticle.innerHTML =
        '<span class="ret-corner tl"></span><span class="ret-corner tr"></span>' +
        '<span class="ret-corner bl"></span><span class="ret-corner br"></span>' +
        '<span class="ret-center"></span>';

      body.appendChild(visual);
      body.appendChild(reticle);
      itemEl.appendChild(body);
      this.itemsWrap.appendChild(itemEl);

      body.addEventListener('click', (e) => {
        if (this.dragMovedRecently) return;
        e.stopPropagation();
        const visibleIdx = this.items.indexOf(itemData);
        if (visibleIdx === -1) return;
        if (visibleIdx === this.activeIdx) {
          if (this.onActiveItemClick) {
            this.onActiveItemClick(itemData);
          } else {
            this.goTo((visibleIdx + 1) % this.items.length);
          }
        } else {
          this.goTo(visibleIdx);
        }
      });

      const pill = document.getElementById('cursorPill');
      const pillText = document.getElementById('cursorPillText');
      body.addEventListener('pointerenter', () => {
        const visibleIdx = this.items.indexOf(itemData);
        if (visibleIdx === this.activeIdx && !this.isDragging && window.innerWidth >= 860 && pill) {
          if (pillText) pillText.textContent = this.pillLabel;
          pill.classList.add('visible');
        }
      });
      body.addEventListener('pointerleave', () => {
        if (pill) pill.classList.remove('visible');
      });

      this.nodes.push({ data: itemData, el: itemEl, body, visual, acc: accStates, lastBlur: 0, visible: true });

      const dot = document.createElement('button');
      dot.className = 'pager-dot' + (idx === 0 ? ' active' : '');
      dot.type = 'button';
      dot.setAttribute('aria-label', `Select ${itemData.title}`);
      dot.addEventListener('click', (e) => {
        e.stopPropagation();
        const visibleIdx = this.items.indexOf(itemData);
        if (visibleIdx !== -1) this.goTo(visibleIdx);
      });
      this.pagerEl.appendChild(dot);
      this.pagerDots.push(dot);
    });
  }

  bindEvents() {
    let startX = 0;
    let startPos = 0;
    let samples = [];

    this.stage.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (e.target.closest('.dial-copy, .dial-pager, button, a')) return;
      this.isDragging = true;
      this.dragMoved = false;
      startX = e.clientX;
      startPos = this.posS;
      samples = [{ x: e.clientX, t: performance.now() }];
      this.stage.classList.add('dragging');
      const pill = document.getElementById('cursorPill');
      if (pill) pill.classList.remove('visible');
    });

    window.addEventListener('pointermove', (e) => {
      if (!this.isDragging) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 5) this.dragMoved = true;
      if (!this.dragMoved) return;
      const now = performance.now();
      samples.push({ x: e.clientX, t: now });
      while (samples.length > 5 && now - samples[0].t > 120) samples.shift();
      this.targetPos = dialClamp(startPos - dx / (this.G.RI * this.G.DELTA), 0, Math.max(0, this.items.length - 1));
    }, { passive: true });

    const finishDrag = () => {
      if (!this.isDragging) return;
      this.isDragging = false;
      this.stage.classList.remove('dragging');
      if (this.dragMoved) {
        this.dragMovedRecently = true;
        setTimeout(() => { this.dragMovedRecently = false; }, 120);
        let velPx = 0;
        if (samples.length >= 2) {
          const dt = (samples[samples.length - 1].t - samples[0].t) / 1000;
          if (dt > 0.005) velPx = (samples[samples.length - 1].x - samples[0].x) / dt;
        }
        const fling = dialClamp((-velPx / (this.G.RI * this.G.DELTA)) * 0.22, -1.2, 1.2);
        const snapIdx = dialClamp(Math.round(this.targetPos + fling), 0, Math.max(0, this.items.length - 1));
        this.goTo(snapIdx);
      }
    };

    window.addEventListener('pointerup', finishDrag);
    window.addEventListener('pointercancel', finishDrag);

    // Horizontal trackpad swipe or Shift+Wheel spins dial without trapping vertical page scroll
    let wheelLock = 0;
    this.stage.addEventListener('wheel', (e) => {
      const horiz = Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey;
      if (!horiz) return;
      e.preventDefault();
      const now = performance.now();
      if (now < wheelLock) return;
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(d) > 14) {
        wheelLock = now + 420;
        const dir = d > 0 ? 1 : -1;
        this.goTo(dialClamp(this.activeIdx + dir, 0, this.items.length - 1));
      }
    }, { passive: false });

    if (this.prevBtn) {
      this.prevBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.goTo((this.activeIdx - 1 + this.items.length) % this.items.length);
      });
    }
    if (this.nextBtn) {
      this.nextBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.goTo((this.activeIdx + 1) % this.items.length);
      });
    }

    if (this.quickTabsSelector) {
      const tabs = document.querySelectorAll(this.quickTabsSelector);
      tabs.forEach(tab => {
        tab.addEventListener('click', () => {
          const idx = parseInt(tab.getAttribute('data-dial-target') || '0', 10);
          this.goTo(idx);
        });
      });
    }

    if ('IntersectionObserver' in window) {
      let spunIn = false;
      const obs = new IntersectionObserver((entries) => {
        this.isVisible = entries[0].isIntersecting;
        if (this.isVisible && !spunIn) {
          spunIn = true;
          this.posS = -0.85;
        }
      }, { threshold: 0.05 });
      obs.observe(this.stage);
    }

    window.addEventListener('resize', () => this.recalcLayout(), { passive: true });
    if ('ResizeObserver' in window) {
      const ro = new ResizeObserver(() => this.recalcLayout());
      ro.observe(this.stage);
    }
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        this.rebuildTextCaches();
        this.lastDrawnRot = NaN;
      });
    }
  }

  measureArcText(text, radius, font, letterSpacingPx) {
    const safeR = Math.max(80, radius);
    this.ringCtx.font = font;
    const glyphs = [];
    let accAngle = 0;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      const w = this.ringCtx.measureText(ch).width;
      glyphs.push({ ch, angle: accAngle + (w * 0.5) / safeR });
      accAngle += (w + letterSpacingPx) / safeR;
    }
    return { font, glyphs, totalAngle: Math.max(accAngle, 0.01) };
  }

  rebuildTextCaches() {
    const fs1 = Math.max(10.5, this.G.W * 0.0112);
    this.textCache1 = this.measureArcText(this.band1Text, Math.max(120, this.G.R - 52), `600 ${fs1.toFixed(1)}px "Barlow Condensed", sans-serif`, fs1 * 0.42);
    const fs2 = Math.max(9.5, this.G.W * 0.0095);
    this.textCache2 = this.measureArcText(this.band2Text, Math.max(90, this.G.R - 86), `600 ${fs2.toFixed(1)}px "Space Grotesk", monospace`, fs2 * 0.24);
  }

  recalcLayout() {
    const rawW = this.stage.clientWidth || window.innerWidth;
    const rawH = this.stage.clientHeight || 580;
    const W = Math.max(260, rawW);
    const H = Math.max(360, rawH);
    const DPR = Math.min(window.devicePixelRatio || 1, 2);

    this.G.W = W;
    this.G.H = H;
    this.G.DPR = DPR;

    if (W >= 860) {
      this.G.R = 1.24 * W;
      this.G.CX = 0.65 * W;
      this.G.CY = 0.28 * H + this.G.R;
      this.G.RI = this.G.R - 0.30 * H;
      this.G.IW = Math.min(340, 0.28 * W);
      this.G.IH = this.G.IW * 0.672;
      this.G.DELTA = (0.40 * W) / this.G.RI;
    } else {
      this.G.R = Math.max(380, 1.48 * W);
      this.G.CX = 0.5 * W;
      this.G.CY = 0.54 * H + this.G.R;
      this.G.RI = this.G.R - 0.18 * H;
      this.G.IW = Math.min(265, 0.62 * W);
      this.G.IH = this.G.IW * 0.672;
      this.G.DELTA = (0.85 * W) / this.G.RI;
    }

    const maxSide = Math.max(this.G.CX, W - this.G.CX) + 120;
    this.G.visHalfSpan = Math.asin(Math.min(0.98, maxSide / this.G.R)) + 0.08;

    if (this.indexMark) {
      const topRimY = this.G.CY - this.G.R;
      this.indexMark.style.left = `${this.G.CX.toFixed(1)}px`;
      this.indexMark.style.top = `${Math.max(16, topRimY - 26).toFixed(1)}px`;
    }

    this.nodes.forEach((node) => {
      node.el.style.width = `${this.G.IW.toFixed(1)}px`;
      node.el.style.height = `${this.G.IH.toFixed(1)}px`;
      node.el.style.marginLeft = `${(-this.G.IW / 2).toFixed(1)}px`;
      node.el.style.marginTop = `${(-this.G.IH / 2).toFixed(1)}px`;

      node.acc.forEach((a) => {
        const sz = a.size * this.G.IW;
        a.el.style.width = `${sz.toFixed(1)}px`;
        a.el.style.height = `${sz.toFixed(1)}px`;
        a.el.style.marginLeft = `${(-sz / 2).toFixed(1)}px`;
        a.el.style.marginTop = `${(-sz / 2).toFixed(1)}px`;
      });
    });

    this.rebuildTextCaches();
    this.drawDiscCanvas();
    this.lastDrawnRot = NaN;
  }

  drawDiscCanvas() {
    const { W, H, DPR, R, CX, CY, visHalfSpan } = this.G;
    this.discCanvas.width = Math.round(W * DPR);
    this.discCanvas.height = Math.round(H * DPR);
    const ctx = this.discCtx;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const discGrad = ctx.createRadialGradient(CX, CY - R * 0.4, R * 0.05, CX, CY, R);
    discGrad.addColorStop(0, '#0f0e13');
    discGrad.addColorStop(0.75, '#131218');
    discGrad.addColorStop(1, '#18141c');

    ctx.save();
    ctx.shadowColor = 'rgba(225, 29, 72, 0.36)';
    ctx.shadowBlur = 110;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = -28;
    ctx.fillStyle = discGrad;
    ctx.beginPath();
    ctx.arc(CX, CY, R, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.arc(CX, CY, R, 0, Math.PI * 2);
    ctx.clip();

    const a0 = -Math.PI / 2 - visHalfSpan;
    const a1 = -Math.PI / 2 + visHalfSpan;
    const minVisR = Math.max(40, CY - H - 80);

    ctx.lineWidth = 1;
    let idx = 0;
    for (let r = R - 16; r >= minVisR; r -= 4.5) {
      const alpha = idx % 3 === 0 ? 0.032 : 0.018;
      ctx.strokeStyle = `rgba(255,255,255,${alpha})`;
      ctx.beginPath();
      ctx.arc(CX, CY, r, a0, a1);
      ctx.stroke();
      idx++;
    }

    const sweep = ctx.createRadialGradient(CX, CY - R + 16, 10, CX, CY - R + 20, Math.min(W * 0.45, 500));
    sweep.addColorStop(0, 'rgba(255, 255, 255, 0.095)');
    sweep.addColorStop(0.45, 'rgba(225, 29, 72, 0.045)');
    sweep.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = sweep;
    ctx.fillRect(0, 0, W, H);

    const safeR = Math.max(40, R);
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(CX, CY, Math.max(1, safeR - 0.75), a0, a1);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(225, 29, 72, 0.22)';
    ctx.beginPath();
    ctx.arc(CX, CY, Math.max(1, safeR - 16), a0, a1);
    ctx.stroke();
    ctx.restore();
  }

  drawCurvedBand(cache, radius, minTheta, maxTheta, color, rot) {
    if (!cache || !cache.glyphs.length) return;
    const ctx = this.ringCtx;
    ctx.font = cache.font;
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const startC = Math.floor(minTheta / cache.totalAngle);
    const endC = Math.ceil(maxTheta / cache.totalAngle);
    for (let c = startC; c <= endC; c++) {
      const base = c * cache.totalAngle;
      for (let i = 0; i < cache.glyphs.length; i++) {
        const g = cache.glyphs[i];
        const theta = base + g.angle;
        if (theta < minTheta || theta > maxTheta || g.ch === ' ') continue;
        const sa = theta + rot;
        ctx.save();
        ctx.translate(this.G.CX + Math.cos(sa) * radius, this.G.CY + Math.sin(sa) * radius);
        ctx.rotate(sa + Math.PI / 2);
        ctx.fillText(g.ch, 0, 0);
        ctx.restore();
      }
    }
  }

  drawRingCanvas(rot) {
    const { W, H, DPR, R, CX, CY, visHalfSpan } = this.G;
    if (this.ringCanvas.width !== Math.round(W * DPR) || this.ringCanvas.height !== Math.round(H * DPR)) {
      this.ringCanvas.width = Math.round(W * DPR);
      this.ringCanvas.height = Math.round(H * DPR);
    }
    const ctx = this.ringCtx;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const minTheta = (-Math.PI / 2 - visHalfSpan) - rot;
    const maxTheta = (-Math.PI / 2 + visHalfSpan) - rot;

    // 1. Knurled Edge
    const knurlStep = 4.8 / R;
    const kStart = Math.floor(minTheta / knurlStep);
    const kEnd = Math.ceil(maxTheta / knurlStep);
    ctx.beginPath();
    ctx.strokeStyle = '#2c2934';
    ctx.lineWidth = 1.6;
    for (let k = kStart; k <= kEnd; k++) {
      const a = k * knurlStep + rot;
      ctx.moveTo(CX + Math.cos(a) * (R - 1), CY + Math.sin(a) * (R - 1));
      ctx.lineTo(CX + Math.cos(a) * (R - 14), CY + Math.sin(a) * (R - 14));
    }
    ctx.stroke();

    // 2. Degree Ticks (1° and 5°)
    const degRad = Math.PI / 180;
    const dStart = Math.floor(minTheta / degRad);
    const dEnd = Math.ceil(maxTheta / degRad);
    ctx.beginPath();
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 1;
    for (let d = dStart; d <= dEnd; d++) {
      if (d % 5 === 0) continue;
      const a = d * degRad + rot;
      ctx.moveTo(CX + Math.cos(a) * (R - 19), CY + Math.sin(a) * (R - 19));
      ctx.lineTo(CX + Math.cos(a) * (R - 26), CY + Math.sin(a) * (R - 26));
    }
    ctx.stroke();

    ctx.beginPath();
    ctx.strokeStyle = 'rgba(255,255,255,0.34)';
    ctx.lineWidth = 1.3;
    for (let d = dStart; d <= dEnd; d++) {
      if (d % 5 !== 0) continue;
      const a = d * degRad + rot;
      ctx.moveTo(CX + Math.cos(a) * (R - 19), CY + Math.sin(a) * (R - 19));
      ctx.lineTo(CX + Math.cos(a) * (R - 33), CY + Math.sin(a) * (R - 33));
    }
    ctx.stroke();

    // 3. Curved Band Typography
    this.drawCurvedBand(this.textCache1, R - 52, minTheta, maxTheta, 'rgba(255,255,255,0.26)', rot);
    this.drawCurvedBand(this.textCache2, R - 86, minTheta, maxTheta, 'rgba(255,77,109,0.52)', rot);
  }

  scrambleReadout(targetText) {
    if (!this.indexReadout) return;
    if (this.scrambleRaf) cancelAnimationFrame(this.scrambleRaf);
    const chars = '0123456789ABCDEF/+-';
    const t0 = performance.now();
    const dur = 300;
    const step = (now) => {
      const p = dialClamp((now - t0) / dur, 0, 1);
      if (p >= 1) {
        this.indexReadout.textContent = targetText;
        this.scrambleRaf = null;
        return;
      }
      const locked = Math.floor(p * targetText.length);
      let out = '';
      for (let i = 0; i < targetText.length; i++) {
        out += i < locked ? targetText[i] : chars[Math.floor(Math.random() * chars.length)];
      }
      this.indexReadout.textContent = out;
      this.scrambleRaf = requestAnimationFrame(step);
    };
    this.scrambleRaf = requestAnimationFrame(step);
  }

  populateCopyInstant(idx) {
    const item = this.items[idx];
    if (!item) return;
    this.copyIdxCur.textContent = String(idx + 1).padStart(2, '0');
    if (this.copyIdxTotal) this.copyIdxTotal.textContent = String(this.items.length).padStart(2, '0');
    this.barFill.style.width = `${((idx + 1) / this.items.length) * 100}%`;
    this.copyTitle.textContent = item.title;
    this.copySub.textContent = item.sub;
    this.copyDesc.textContent = item.desc;
    this.copyChips.innerHTML = (item.chips || []).map(c => `<span class="chip">${c}</span>`).join('');
    if (this.indexReadout) this.indexReadout.textContent = item.readout;
    if (this.onActiveChange) this.onActiveChange(item, idx);
  }

  syncExternalUI(idx) {
    const activeItem = this.items[idx];
    this.nodes.forEach((n) => {
      n.el.classList.toggle('is-active', n.data === activeItem);
    });
    this.pagerDots.forEach((dot, rawIdx) => {
      dot.classList.toggle('active', this.allItems[rawIdx] === activeItem);
    });
    if (this.quickTabsSelector) {
      document.querySelectorAll(this.quickTabsSelector).forEach(tab => {
        const tIdx = parseInt(tab.getAttribute('data-dial-target') || '-1', 10);
        tab.classList.toggle('active', tIdx === idx);
      });
    }
  }

  goTo(idx) {
    if (!this.items.length) return;
    const nextIdx = dialClamp(idx, 0, this.items.length - 1);
    this.targetPos = nextIdx;
    if (nextIdx === this.activeIdx) return;

    this.activeIdx = nextIdx;
    this.syncExternalUI(nextIdx);
    playMechanicalRelaySound('snap');

    const item = this.items[nextIdx];
    this.copyIdxCur.textContent = String(nextIdx + 1).padStart(2, '0');
    if (this.copyIdxTotal) this.copyIdxTotal.textContent = String(this.items.length).padStart(2, '0');
    this.barFill.style.width = `${((nextIdx + 1) / this.items.length) * 100}%`;
    this.scrambleReadout(item.readout);

    clearTimeout(this.swapTimer);
    const blocks = [this.copySub, this.copyDesc, this.copyChips, this.copyControls].filter(Boolean);
    this.copyTitle.style.transition = 'transform 0.55s cubic-bezier(0.77, 0, 0.18, 1)';
    this.copyTitle.classList.add('out');
    blocks.forEach(el => {
      el.style.transitionDelay = '0ms';
      el.classList.add('out');
    });

    this.swapTimer = setTimeout(() => {
      this.copyTitle.textContent = item.title;
      this.copySub.textContent = item.sub;
      this.copyDesc.textContent = item.desc;
      this.copyChips.innerHTML = (item.chips || []).map(c => `<span class="chip">${c}</span>`).join('');

      this.copyTitle.style.transition = 'none';
      this.copyTitle.classList.remove('out');
      this.copyTitle.style.transform = 'translateY(108%)';
      void this.copyTitle.offsetHeight;
      this.copyTitle.style.transition = 'transform 0.55s cubic-bezier(0.77, 0, 0.18, 1)';
      this.copyTitle.style.transform = 'translateY(0)';

      blocks.forEach((el, k) => {
        el.style.transitionDelay = `${k * 65}ms`;
        el.classList.remove('out');
      });

      if (this.onActiveChange) this.onActiveChange(item, nextIdx);
    }, 260);
  }

  setFilter(category) {
    this.items = category === 'all'
      ? this.allItems.slice()
      : this.allItems.filter(item => item.category === category);

    this.nodes.forEach((n, rawIdx) => {
      const included = this.items.includes(n.data);
      n.el.classList.toggle('is-filtered-out', !included);
      if (this.pagerDots[rawIdx]) {
        this.pagerDots[rawIdx].classList.toggle('is-filtered-out', !included);
      }
    });

    this.activeIdx = 0;
    this.targetPos = 0;
    this.posS = -0.5;
    this.lastDrawnRot = NaN;
    this.syncExternalUI(0);
    this.populateCopyInstant(0);
  }

  startLoop() {
    let lastTime = performance.now();
    const tick = (now) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (this.isVisible) {
        this.posS += (this.targetPos - this.posS) * (1 - Math.exp(-dt * 10));
        if (Math.abs(this.targetPos - this.posS) < 0.0002) this.posS = this.targetPos;

        const instVel = dt > 0 ? (this.posS - this.prevPosS) / dt : 0;
        this.velS += (instVel - this.velS) * (1 - Math.exp(-dt * 16));
        this.prevPosS = this.posS;

        const rot = -this.posS * this.G.DELTA;
        if (Number.isNaN(this.lastDrawnRot) || Math.abs(rot - this.lastDrawnRot) > 0.00004) {
          this.drawRingCanvas(rot);
          this.lastDrawnRot = rot;
        }

        const moving = Math.abs(this.velS) > 0.05;
        const blurPx = moving ? Math.round(Math.min(6, Math.abs(this.velS) * 2.2) * 2) / 2 : 0;

        for (let rawIdx = 0; rawIdx < this.nodes.length; rawIdx++) {
          const node = this.nodes[rawIdx];
          const i = this.items.indexOf(node.data);
          if (i === -1) continue;

          const d = i - this.posS;
          const absD = Math.abs(d);

          if (absD > 1.85) {
            if (node.visible) {
              node.el.style.visibility = 'hidden';
              node.visible = false;
            }
            continue;
          }
          if (!node.visible) {
            node.el.style.visibility = 'visible';
            node.visible = true;
          }

          const ang = -Math.PI / 2 + d * this.G.DELTA;
          const ix = this.G.CX + Math.cos(ang) * this.G.RI;
          const iy = this.G.CY + Math.sin(ang) * this.G.RI;
          const rotDeg = (d * this.G.DELTA) * (180 / Math.PI);
          const op = 1 - Math.min(0.62, absD * 0.5);

          node.el.style.transform = `translate3d(${ix.toFixed(2)}px, ${iy.toFixed(2)}px, 0) rotate(${rotDeg.toFixed(3)}deg)`;
          node.el.style.opacity = op.toFixed(3);

          if (blurPx !== node.lastBlur) {
            node.lastBlur = blurPx;
            node.visual.style.filter = blurPx > 0
              ? `blur(${blurPx}px) drop-shadow(0 24px 26px rgba(0,0,0,0.85))`
              : 'drop-shadow(0 24px 26px rgba(0,0,0,0.85))';
          }

          const target = Math.max(0, 1 - absD * 1.15);
          for (let j = 0; j < node.acc.length; j++) {
            const a = node.acc[j];
            const force = (target - a.s) * a.stiff - a.sv * a.damp;
            a.sv += force * dt;
            a.s += a.sv * dt;

            const spread = 1 + (1 - a.s) * 0.9;
            const ax = a.x * this.G.IW * spread;
            const ay = a.y * this.G.IW * spread;
            const idle = Math.sin(now * 0.0014 + a.phase) * 2.2 * dialClamp(a.s, 0, 1);
            const arot = a.rot + (1 - a.s) * 80 * a.rnd + idle;
            const aop = dialClamp(a.s * 1.4, 0, 1);

            a.el.style.transform = `translate3d(${ax.toFixed(1)}px, ${ay.toFixed(1)}px, 0) rotate(${arot.toFixed(2)}deg)`;
            a.el.style.opacity = aop.toFixed(3);
          }
        }
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
}

/**
 * 5. Initialize Skills & Projects Rotating Lens Dial Stages
 */
function initApertureDials() {
  const skillsData = [
    {
      id: 'iot',
      modelId: 'iot',
      title: 'IoT & Embedded Systems',
      sub: 'HARDWARE & CLOUD · 240MHz',
      readout: 'ESP32',
      desc: 'การพัฒนาฮาร์ดแวร์อัจฉริยะ เซนเซอร์ตรวจวัด และเชื่อมต่อระบบคลาวด์แบบเรียลไทม์ด้วย Arduino & C++',
      chips: ['ESP32 Microcontroller', 'Smart Home System', 'Sensor Interfacing', 'Arduino & C++'],
      props: [
        ['chip', -0.64, -0.14, -20, 0.2],
        ['oled', 0.66, 0.16, 12, 0.22],
        ['probe', -0.5, 0.46, 22, 0.22],
        ['relay', 0.58, -0.4, -10, 0.22]
      ]
    },
    {
      id: 'web',
      modelId: 'web',
      title: 'Web Development',
      sub: 'FULLSTACK & API · MODERN UI',
      readout: 'ES6+',
      desc: 'สร้างเว็บแอปพลิเคชันแบบอินเทอร์แอกทีฟ ออกแบบ 2.5D UI ที่รองรับทุกขนาดหน้าจอและเชื่อมต่อระบบหลังบ้าน API',
      chips: ['HTML5 & Modern CSS3', 'JavaScript (ES6+)', 'PHP Backend', 'Responsive 2.5D UI'],
      props: [
        ['html', -0.62, -0.18, -14, 0.2],
        ['js', 0.64, 0.12, 16, 0.2],
        ['php', -0.48, 0.46, 0, 0.22],
        ['ui', 0.56, -0.42, -18, 0.22]
      ]
    },
    {
      id: 'sys',
      modelId: 'sys',
      title: 'Systems & Platforms',
      sub: 'OS & WORKFLOW · DEVOPS',
      readout: 'LINUX',
      desc: 'การจัดการระบบปฏิบัติการ Linux และ Windows เครื่องมือควบคุมเวอร์ชัน Git/GitHub และสภาพแวดล้อมพัฒนา',
      chips: ['Linux Environment', 'Windows Workstation', 'Git & GitHub', 'VS Code Live Server'],
      props: [
        ['term', -0.64, -0.2, 14, 0.2],
        ['git', 0.62, 0.24, 0, 0.2],
        ['usb', 0.52, -0.44, -25, 0.2],
        ['cloud', -0.52, 0.42, 18, 0.2]
      ]
    },
    {
      id: 'telemetry',
      modelId: 'telemetry',
      title: 'Telemetry & 2.5D Motion',
      sub: 'MQTT TLS · WEBGL & AUDIO',
      readout: 'MQTT5',
      desc: 'การสตรีมข้อมูล IoT ผ่าน MQTT TLS 1.3 พร้อมหน้าปัด Oscilloscope สดและการสังเคราะห์เสียง Web Audio DSP',
      chips: ['MQTT QoS 1 TLS', 'Three.js WebGL', 'Web Audio DSP', 'Oscilloscope HUD'],
      props: [
        ['wave', -0.64, -0.16, -12, 0.22],
        ['cloud', 0.64, 0.2, 10, 0.2],
        ['chip', 0.54, -0.42, 24, 0.2],
        ['ui', -0.48, 0.46, -16, 0.2]
      ]
    }
  ];

  new ApertureDialStage({
    stageId: 'skillsDialStage',
    band1Text: 'PONGSAKORN · CORE CAPABILITIES · IOT & EMBEDDED · FULLSTACK WEB · SYSTEMS · ',
    band2Text: 'ESP32 240MHz · ES6+ · PHP 8 · LINUX · GIT · MQTT 5.0 · I2C 400kHz · ',
    pillLabel: 'VIEW STACK',
    quickTabsSelector: '#skillsQuickTabs .dial-tab-btn',
    items: skillsData
  });

  const projectsData = [
    {
      id: 'smartfarm',
      modelId: 'smartfarm',
      category: 'iot',
      title: '1. SMART FARM ESP32',
      sub: 'HARDWARE & IOT · COMPLETED',
      readout: 'ESP32',
      desc: 'พัฒนาโดยมีหน้าเว็บควบคุมและสามารถอ่านค่าเซนเซอร์บนหน้าเว็บที่ไหนก็ได้ พร้อมระบบควบคุมมอเตอร์รดน้ำอัตโนมัติ ติดตามสภาพแวดล้อมเป็นกราฟเรียลไทม์',
      chips: ['ESP32', 'C++', 'Web Dashboard', 'Automation'],
      link: null,
      props: [
        ['probe', -0.64, -0.14, -18, 0.22],
        ['oled', 0.66, 0.16, 12, 0.22],
        ['relay', -0.5, 0.44, 14, 0.22],
        ['chip', 0.58, -0.4, -22, 0.2]
      ]
    },
    {
      id: 'itacademy',
      modelId: 'itacademy',
      category: 'web',
      title: '2. IT ACADEMY HUB',
      sub: 'WEB PLATFORM · LIVE ON VERCEL',
      readout: 'LIVE',
      desc: 'เว็บไซต์สำหรับเรียนรู้สายงาน IT ทั้ง IoT, Network, Web App และภาษาโปรแกรมมิ่ง รวมคู่มือ แหล่งเรียนรู้ และแนวทางสู่สายอาชีพเทคโนโลยี',
      chips: ['Web Application', 'HTML/CSS/JS', 'PHP', 'Education'],
      link: 'https://it-academy-online.vercel.app/',
      props: [
        ['html', -0.62, -0.2, -16, 0.2],
        ['php', 0.64, 0.14, 14, 0.22],
        ['js', -0.52, 0.44, 20, 0.2],
        ['cloud', 0.56, -0.42, -12, 0.2]
      ]
    },
    {
      id: 'smartdetect',
      modelId: 'smartdetect',
      category: 'iot',
      title: '3. SMART DETECTION',
      sub: 'HARDWARE & IOT SECURITY · COMPLETED',
      readout: 'PIR-IR',
      desc: 'ระบบเซนเซอร์ตรวจจับความเคลื่อนไหวอัจฉริยะ เชื่อมต่อไมโครคอนโทรลเลอร์ส่งข้อมูลผ่านโพรโทคอล MQTT แจ้งเตือนความปลอดภัยแบบเรียลไทม์',
      chips: ['ESP32', 'PIR Sensor', 'MQTT', 'IoT Security'],
      link: null,
      props: [
        ['pir', -0.64, -0.16, -15, 0.22],
        ['wave', 0.64, 0.2, 10, 0.22],
        ['chip', 0.54, -0.44, 24, 0.2],
        ['cloud', -0.5, 0.44, -20, 0.2]
      ]
    },
    {
      id: 'bloompetal',
      modelId: 'bloompetal',
      category: 'web',
      title: '4. BLOOM & PETAL',
      sub: 'E-COMMERCE PLATFORM · FEATURED',
      readout: 'STORE',
      desc: 'เว็บแอปพลิเคชันระบบสั่งซื้อสินค้าออนไลน์สำหรับร้านดอกไม้ รองรับระบบตะกร้าสินค้า (Cart) ค้นหา และออกแบบหน้าเว็บแบบ Responsive ทุกอุปกรณ์',
      chips: ['HTML5 / CSS3', 'JavaScript', 'Firebase Hosting', 'E-Commerce UI'],
      link: null,
      props: [
        ['cart', -0.62, -0.16, -14, 0.22],
        ['ui', 0.64, 0.18, 16, 0.22],
        ['js', -0.5, 0.46, 18, 0.2],
        ['html', 0.56, -0.42, -20, 0.2]
      ]
    }
  ];

  const inspectBtn = document.getElementById('projectsDialInspectBtn');
  const visitLink = document.getElementById('projectsDialVisitLink');
  const catalogCards = document.querySelectorAll('.catalog-row-card');

  window.__projectsDial = new ApertureDialStage({
    stageId: 'projectsDialStage',
    band1Text: 'PORTFOLIO ARCHIVE · SMART FARM ESP32 · IT ACADEMY · SMART DETECTION · BLOOM & PETAL · ',
    band2Text: 'GPIO 21 · 400kHz · SSL TLS · PWM · 12-BIT ADC · OLED · VERCEL · ',
    pillLabel: 'VIEW PROJECT',
    items: projectsData,
    onActiveChange: (item) => {
      if (inspectBtn) inspectBtn.setAttribute('data-project', item.id);
      if (visitLink) {
        if (item.link) {
          visitLink.href = item.link;
          visitLink.style.display = 'inline-flex';
        } else {
          visitLink.style.display = 'none';
        }
      }
      catalogCards.forEach(card => {
        card.classList.toggle('dial-selected', card.getAttribute('data-project-id') === item.id);
      });
      if (!window.__projectSyncLock && window.__catalogCarousel && typeof window.__catalogCarousel.goToProjectId === 'function') {
        window.__projectSyncLock = true;
        window.__catalogCarousel.goToProjectId(item.id, { fromDial: true });
        window.__projectSyncLock = false;
      }
    },
    onActiveItemClick: (item) => {
      if (inspectBtn) {
        inspectBtn.setAttribute('data-project', item.id);
        inspectBtn.click();
      }
    }
  });
}

/* ==========================================================================
   Part 10: Stride-Inspired 3D Curved Arc Project Catalog Carousel
   - Smooth cubic-bezier arc glide, circular infinite loop, drag-to-scrub with
     momentum fling, idle sine float, feathered radial reveal, hollow index
     counter swap, autoplay toggle, filter support & 2-way dial sync.
   ========================================================================== */

function createStrideBezier(x1, y1, x2, y2) {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const sampleX = (t) => ((ax * t + bx) * t + cx) * t;
  const sampleY = (t) => ((ay * t + by) * t + cy) * t;
  const sampleDX = (t) => (3 * ax * t + 2 * bx) * t + cx;

  return function (x) {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 6; i++) {
      const err = sampleX(t) - x;
      if (Math.abs(err) < 1e-5) break;
      const d = sampleDX(t);
      if (Math.abs(d) < 1e-6) break;
      t -= err / d;
    }
    return sampleY(dialClamp(t, 0, 1));
  };
}

class StrideProjectCarousel {
  constructor(stageEl) {
    this.stage = stageEl;
    this.track = stageEl.querySelector('#catalogStrideTrack');
    this.revealEl = stageEl.querySelector('#catalogStrideReveal');
    this.countEl = stageEl.querySelector('#catalogArcCount');
    this.activeLabelEl = stageEl.querySelector('#catalogActiveLabel');
    this.dotsWrap = stageEl.querySelector('#catalogArcDots');
    this.prevBtn = stageEl.querySelector('#catalogArcPrev');
    this.nextBtn = stageEl.querySelector('#catalogArcNext');
    this.autoBtn = stageEl.querySelector('#catalogAutoBtn');

    this.allCards = Array.from(this.track ? this.track.querySelectorAll('.catalog-row-card') : []);
    this.visibleCards = this.allCards.slice();
    if (!this.track || !this.allCards.length) return;

    this.glideEase = createStrideBezier(0.25, 0.75, 0.2, 1);
    this.GLIDE_MS = 650;
    this.REVEAL_MS = 420;
    this.AUTO_MS = 3800;

    this.projectAccents = {
      smartfarm: 'radial-gradient(ellipse 72% 65% at 50% 52%, rgba(225, 29, 72, 0.28) 0%, rgba(16, 185, 129, 0.1) 52%, transparent 80%)',
      itacademy: 'radial-gradient(ellipse 72% 65% at 50% 52%, rgba(225, 29, 72, 0.26) 0%, rgba(56, 189, 248, 0.14) 52%, transparent 80%)',
      smartdetect: 'radial-gradient(ellipse 72% 65% at 50% 52%, rgba(255, 45, 85, 0.28) 0%, rgba(245, 158, 11, 0.12) 52%, transparent 80%)',
      bloompetal: 'radial-gradient(ellipse 72% 65% at 50% 52%, rgba(244, 63, 94, 0.3) 0%, rgba(192, 132, 252, 0.14) 52%, transparent 80%)'
    };

    // Motion state
    this.pos = 0;
    this.activeIdx = 0;
    this.glide = null;
    this.revealAnim = null;
    this.countTimer = null;

    // Drag & interaction state
    this.isDragging = false;
    this.dragStarted = false;
    this.dragPointerId = null;
    this.dragStartX = 0;
    this.dragStartPos = 0;
    this.dragLastX = 0;
    this.dragLastT = 0;
    this.dragVel = 0;
    this.suppressClickUntil = 0;

    // Hover 3D tilt & poke state (center card)
    this.isFinePointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    this.isHoveringStage = false;
    this.tiltTargetX = 0;
    this.tiltTargetY = 0;
    this.tiltX = 0;
    this.tiltY = 0;
    this.pokeAnim = null;

    // Autoplay & viewport visibility
    this.isAutoPlaying = true;
    this.isVisible = true;
    this.lastAutoTick = performance.now();

    this.stageW = this.stage.clientWidth || 960;
    this.buildDots();
    this.bindEvents();
    this.updateHUD(0, true);
    this.layoutCards(performance.now());
    this.startLoop();
  }

  getSlotStep() {
    const w = this.stageW || this.stage.clientWidth || 960;
    if (w < 540) return Math.max(255, w * 0.84);
    if (w < 860) return Math.max(300, w * 0.56);
    return Math.min(418, Math.max(330, w * 0.38));
  }

  sampleArc(rel) {
    const step = this.getSlotStep();
    const isNarrow = (this.stageW || 960) < 600;
    const slots = [
      { dx: 0, dy: 0, rz: 0, ry: 0, sc: 1.0, op: 1.0 },
      { dx: step, dy: isNarrow ? 22 : 30, rz: isNarrow ? 3.5 : 4.8, ry: isNarrow ? 12 : 16, sc: isNarrow ? 0.86 : 0.88, op: isNarrow ? 0.45 : 0.78 },
      { dx: step * 1.84, dy: isNarrow ? 54 : 74, rz: 9.2, ry: 26, sc: 0.74, op: isNarrow ? 0.0 : 0.34 },
      { dx: step * 2.52, dy: 118, rz: 13.5, ry: 34, sc: 0.62, op: 0 }
    ];

    const absR = Math.abs(rel);
    const sign = rel < 0 ? -1 : 1;
    const clamped = Math.min(absR, slots.length - 1);
    const i0 = Math.floor(clamped);
    const i1 = Math.min(slots.length - 1, i0 + 1);
    const f = clamped - i0;
    const a = slots[i0];
    const b = slots[i1];

    return {
      dx: (a.dx + (b.dx - a.dx) * f) * sign,
      dy: a.dy + (b.dy - a.dy) * f,
      rz: (a.rz + (b.rz - a.rz) * f) * sign,
      ry: (a.ry + (b.ry - a.ry) * f) * -sign,
      sc: a.sc + (b.sc - a.sc) * f,
      op: a.op + (b.op - a.op) * f
    };
  }

  wrapIndex(idx) {
    const n = this.visibleCards.length;
    if (!n) return 0;
    return ((idx % n) + n) % n;
  }

  relativeOffset(cardIdx, posVal) {
    const n = this.visibleCards.length;
    if (n <= 1) return 0;
    if (n === 2) {
      return cardIdx - posVal;
    }
    let d = ((cardIdx - posVal) % n + n) % n;
    if (d > n / 2) d -= n;
    return d;
  }

  buildDots() {
    if (!this.dotsWrap) return;
    this.dotsWrap.innerHTML = '';
    this.dots = this.visibleCards.map((card, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'stride-dot' + (i === this.activeIdx ? ' active' : '');
      const titleEl = card.querySelector('.project-title');
      btn.setAttribute('aria-label', titleEl ? titleEl.textContent.trim() : `ผลงาน ${i + 1}`);
      btn.setAttribute('aria-selected', i === this.activeIdx ? 'true' : 'false');
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.goTo(i);
      });
      this.dotsWrap.appendChild(btn);
      return btn;
    });
  }

  triggerRevealWash(projId) {
    if (!this.revealEl) return;
    const grad = this.projectAccents[projId] || this.projectAccents.smartfarm;
    this.revealEl.style.background = grad;
    this.revealAnim = {
      start: performance.now(),
      dur: this.REVEAL_MS
    };
  }

  animateCounter(nextNumStr, instant = false) {
    if (!this.countEl) return;
    clearTimeout(this.countTimer);
    if (instant || this.countEl.textContent === nextNumStr) {
      this.countEl.textContent = nextNumStr;
      this.countEl.classList.remove('is-out', 'is-prep');
      return;
    }
    this.countEl.classList.add('is-out');
    this.countTimer = setTimeout(() => {
      this.countEl.classList.remove('is-out');
      this.countEl.classList.add('is-prep');
      this.countEl.textContent = nextNumStr;
      void this.countEl.offsetHeight;
      this.countEl.classList.remove('is-prep');
    }, 150);
  }

  updateHUD(idx, instant = false) {
    const n = this.visibleCards.length;
    if (!n) return;
    const safeIdx = this.wrapIndex(idx);
    const activeCard = this.visibleCards[safeIdx];
    const numStr = String(safeIdx + 1).padStart(2, '0');
    const totalStr = String(n).padStart(2, '0');

    this.animateCounter(numStr, instant);

    if (this.activeLabelEl && activeCard) {
      const tagEl = activeCard.querySelector('.project-tag');
      const tagTxt = tagEl ? tagEl.textContent.trim() : 'PROJECT';
      this.activeLabelEl.textContent = `${numStr} / ${totalStr} · ${tagTxt}`;
    }

    if (this.dots && this.dots.length) {
      this.dots.forEach((dot, i) => {
        const isAct = i === safeIdx;
        dot.classList.toggle('active', isAct);
        dot.setAttribute('aria-selected', isAct ? 'true' : 'false');
      });
    }

    this.visibleCards.forEach((card, i) => {
      const isCenter = i === safeIdx;
      card.classList.toggle('is-arc-center', isCenter);
      card.classList.toggle('dial-selected', isCenter);
    });

    if (!instant && activeCard) {
      const projId = activeCard.getAttribute('data-project-id');
      this.triggerRevealWash(projId);
    }
  }

  syncProjectsDial(activeCard) {
    if (!activeCard || window.__projectSyncLock || !window.__projectsDial) return;
    const projId = activeCard.getAttribute('data-project-id');
    const matchIdx = window.__projectsDial.items.findIndex(it => it.id === projId);
    if (matchIdx !== -1 && window.__projectsDial.activeIdx !== matchIdx) {
      window.__projectSyncLock = true;
      window.__projectsDial.goTo(matchIdx);
      window.__projectSyncLock = false;
    }
  }

  goTo(targetIdx, opts = {}) {
    const n = this.visibleCards.length;
    if (!n) return;

    const from = this.pos;
    let to;
    let nextActive;

    if (n === 1) {
      to = 0;
      nextActive = 0;
    } else if (n === 2) {
      nextActive = ((targetIdx % 2) + 2) % 2;
      to = nextActive;
    } else {
      nextActive = this.wrapIndex(targetIdx);
      let delta = ((nextActive - from) % n + n) % n;
      if (delta > n / 2) delta -= n;
      if (opts.forceDir === 1 && delta <= 0) delta += n;
      if (opts.forceDir === -1 && delta >= 0) delta -= n;
      to = from + delta;
    }

    this.lastAutoTick = performance.now();
    this.activeIdx = nextActive;
    this.glide = {
      from,
      to,
      start: performance.now(),
      dur: opts.instant ? 0 : this.GLIDE_MS
    };

    if (opts.instant) {
      this.pos = to;
      this.glide = null;
    }

    this.updateHUD(nextActive, Boolean(opts.instant));

    if (!opts.fromDial && !opts.silent) {
      playMechanicalRelaySound('snap');
    }
    if (!opts.fromDial) {
      this.syncProjectsDial(this.visibleCards[nextActive]);
    }
  }

  step(delta) {
    const n = this.visibleCards.length;
    if (n <= 1) return;
    if (n === 2) {
      this.goTo(this.activeIdx === 0 ? 1 : 0);
      return;
    }
    this.goTo(this.activeIdx + delta, { forceDir: delta > 0 ? 1 : -1 });
  }

  goToProjectId(projId, opts = {}) {
    const idx = this.visibleCards.findIndex(c => c.getAttribute('data-project-id') === projId);
    if (idx === -1) return;
    if (idx === this.activeIdx && !this.glide) return;
    this.goTo(idx, opts);
  }

  setFilter(category) {
    this.visibleCards = category === 'all'
      ? this.allCards.slice()
      : this.allCards.filter(card => card.getAttribute('data-category') === category);

    this.allCards.forEach(card => {
      if (!this.visibleCards.includes(card)) {
        card.classList.remove('is-arc-center', 'dial-selected');
      }
    });

    this.glide = null;
    this.pos = 0;
    this.activeIdx = 0;
    this.lastAutoTick = performance.now();
    this.buildDots();
    this.updateHUD(0, true);
    this.layoutCards(performance.now());
  }

  triggerCenterPoke() {
    this.pokeAnim = {
      start: performance.now(),
      dur: 340
    };
  }

  bindEvents() {
    if (this.prevBtn) {
      this.prevBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.step(-1);
      });
    }

    if (this.nextBtn) {
      this.nextBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.step(1);
      });
    }

    if (this.autoBtn) {
      this.autoBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.isAutoPlaying = !this.isAutoPlaying;
        this.autoBtn.classList.toggle('is-playing', this.isAutoPlaying);
        this.autoBtn.setAttribute('aria-pressed', this.isAutoPlaying ? 'true' : 'false');
        this.lastAutoTick = performance.now();
        playMechanicalRelaySound('snap');
      });
    }

    // Keyboard navigation when carousel is focused
    this.stage.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        this.step(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        this.step(-1);
      }
    });

    // Click side cards to glide smoothly to center; click center body for Stride spring poke
    this.allCards.forEach(card => {
      card.addEventListener('click', (e) => {
        if (performance.now() < this.suppressClickUntil) {
          e.preventDefault();
          return;
        }
        if (e.target.closest('button, a, .xray-card-preview')) return;

        const visIdx = this.visibleCards.indexOf(card);
        if (visIdx === -1) return;

        if (visIdx !== this.activeIdx) {
          this.goTo(visIdx);
        } else {
          this.triggerCenterPoke();
          playMechanicalRelaySound('snap');
        }
      });
    });

    // Pointer hover tilt & autoplay pause on hover
    this.stage.addEventListener('pointerenter', () => {
      this.isHoveringStage = true;
    });

    this.stage.addEventListener('pointerleave', () => {
      this.isHoveringStage = false;
      this.tiltTargetX = 0;
      this.tiltTargetY = 0;
      this.lastAutoTick = performance.now();
    });

    if (this.isFinePointer) {
      this.stage.addEventListener('pointermove', (e) => {
        if (this.isDragging) return;
        const centerCard = this.visibleCards[this.activeIdx];
        if (!centerCard) return;

        // Keep X-Ray Spotlight steady when pointer is inspecting Smart Farm PCB
        if (e.target.closest && e.target.closest('.xray-card-preview')) {
          this.tiltTargetX = 0;
          this.tiltTargetY = 0;
          return;
        }

        const rect = centerCard.getBoundingClientRect();
        if (
          e.clientX >= rect.left &&
          e.clientX <= rect.right &&
          e.clientY >= rect.top &&
          e.clientY <= rect.bottom
        ) {
          const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
          this.tiltTargetX = dialClamp(-ny * 5.5, -5.5, 5.5);
          this.tiltTargetY = dialClamp(nx * 5.5, -5.5, 5.5);
          centerCard.style.setProperty('--card-x', `${(e.clientX - rect.left).toFixed(1)}px`);
          centerCard.style.setProperty('--card-y', `${(e.clientY - rect.top).toFixed(1)}px`);
        } else {
          this.tiltTargetX = 0;
          this.tiltTargetY = 0;
        }
      });
    }

    // Horizontal Drag-to-Scrub with Velocity Momentum Fling (Stride signature mechanic)
    this.stage.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (e.target.closest('button, a, .xray-card-preview, .stride-controls-dock, .stride-hud-top')) return;
      if (this.visibleCards.length <= 1) return;

      this.isDragging = true;
      this.dragStarted = false;
      this.dragPointerId = e.pointerId;
      this.dragStartX = e.clientX;
      this.dragStartPos = this.pos;
      this.dragLastX = e.clientX;
      this.dragLastT = performance.now();
      this.dragVel = 0;
      this.glide = null;
    });

    this.stage.addEventListener('pointermove', (e) => {
      if (!this.isDragging || e.pointerId !== this.dragPointerId) return;
      const dx = e.clientX - this.dragStartX;
      if (!this.dragStarted && Math.abs(dx) > 6) {
        this.dragStarted = true;
        this.stage.classList.add('is-dragging');
        this.tiltTargetX = 0;
        this.tiltTargetY = 0;
        try { this.stage.setPointerCapture(e.pointerId); } catch (err) {}
      }
      if (!this.dragStarted) return;

      const stepPx = this.getSlotStep();
      const now = performance.now();
      const dt = Math.max(8, now - this.dragLastT);
      const rawPos = this.dragStartPos - dx / stepPx;

      const nextPos = this.visibleCards.length === 2
        ? dialClamp(rawPos, -0.35, 1.35)
        : rawPos;

      const instVel = -(e.clientX - this.dragLastX) / stepPx / dt;
      this.dragVel = this.dragVel * 0.65 + instVel * 0.35;
      this.pos = nextPos;
      this.dragLastX = e.clientX;
      this.dragLastT = now;
    });

    const finishDrag = (e) => {
      if (!this.isDragging || (e && e.pointerId !== this.dragPointerId)) return;
      const wasDragged = this.dragStarted;
      this.isDragging = false;
      this.dragStarted = false;
      this.stage.classList.remove('is-dragging');

      if (wasDragged) {
        this.suppressClickUntil = performance.now() + 180;
        try {
          if (this.stage.hasPointerCapture(this.dragPointerId)) {
            this.stage.releasePointerCapture(this.dragPointerId);
          }
        } catch (err) {}

        const n = this.visibleCards.length;
        const fling = dialClamp(this.dragVel * 220, -1.6, 1.6);
        const projected = Math.round(this.pos + fling);

        if (n === 2) {
          this.goTo(dialClamp(projected, 0, 1));
        } else {
          this.goTo(projected);
        }
      }
      this.dragPointerId = null;
    };

    this.stage.addEventListener('pointerup', finishDrag);
    this.stage.addEventListener('pointercancel', finishDrag);

    // Resize & IntersectionObserver
    const updateStageW = () => {
      this.stageW = Math.max(260, this.stage.clientWidth || window.innerWidth || 960);
    };
    window.addEventListener('resize', updateStageW, { passive: true });
    if ('ResizeObserver' in window) {
      const ro = new ResizeObserver(updateStageW);
      ro.observe(this.stage);
    }

    if ('IntersectionObserver' in window) {
      const obs = new IntersectionObserver((entries) => {
        this.isVisible = entries[0].isIntersecting;
        if (this.isVisible) {
          this.lastAutoTick = performance.now();
        }
      }, { threshold: 0.12 });
      obs.observe(this.stage);
    }
  }

  layoutCards(now) {
    const n = this.visibleCards.length;
    if (!n) return;

    const floatAmp = this.dragStarted ? 0 : 1;

    // Center card spring squash/stretch poke factor
    let pokeSx = 1;
    let pokeSy = 1;
    if (this.pokeAnim) {
      const p = (now - this.pokeAnim.start) / this.pokeAnim.dur;
      if (p >= 1) {
        this.pokeAnim = null;
      } else if (p < 0.32) {
        const k = p / 0.32;
        pokeSx = 1 + 0.045 * Math.sin(k * Math.PI * 0.5);
        pokeSy = 1 - 0.045 * Math.sin(k * Math.PI * 0.5);
      } else if (p < 0.68) {
        const k = (p - 0.32) / 0.36;
        pokeSx = 1.045 - 0.065 * k;
        pokeSy = 0.955 + 0.07 * k;
      } else {
        const k = (p - 0.68) / 0.32;
        pokeSx = 0.98 + 0.02 * k;
        pokeSy = 1.025 - 0.025 * k;
      }
    }

    for (let i = 0; i < n; i++) {
      const card = this.visibleCards[i];
      const rel = this.relativeOffset(i, this.pos);
      const slot = this.sampleArc(rel);
      const absR = Math.abs(rel);

      // Gentle Stride sine wave bobbing
      const bobY = Math.sin((now / 4600) * Math.PI * 2 + 1.37 * i) * 5.8 * floatAmp;
      const bobRz = Math.sin((now / 4600) * Math.PI * 2 + 1.37 * i + 1.1) * 0.55 * floatAmp;

      const isCenter = i === this.activeIdx && absR < 0.45;
      const rx = isCenter ? this.tiltX : 0;
      const ry = slot.ry + (isCenter ? this.tiltY : 0);
      const sx = slot.sc * (isCenter ? pokeSx : 1);
      const sy = slot.sc * (isCenter ? pokeSy : 1);

      const tx = slot.dx.toFixed(2);
      const ty = (slot.dy + bobY).toFixed(2);
      const rz = (slot.rz + bobRz).toFixed(2);

      card.style.transform =
        `translate3d(calc(-50% + ${tx}px), calc(-50% + ${ty}px), 0) ` +
        `rotateZ(${rz}deg) rotateY(${ry.toFixed(2)}deg) rotateX(${rx.toFixed(2)}deg) ` +
        `scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;

      card.style.opacity = slot.op.toFixed(3);
      card.style.zIndex = String(Math.round(40 - absR * 12));
      card.style.pointerEvents = slot.op > 0.08 ? 'auto' : 'none';
    }
  }

  updateRevealWash(now) {
    if (!this.revealAnim || !this.revealEl) return;
    const p = dialClamp((now - this.revealAnim.start) / this.revealAnim.dur, 0, 1);
    const eased = 1 - Math.pow(1 - p, 3);
    const maxR = Math.hypot(this.stageW || 960, 560) * 0.72;
    const r = eased * maxR;
    const feather = Math.max(48, r * 0.32);
    const maskVal = `radial-gradient(circle at 50% 52%, #000 ${Math.max(0, r - feather).toFixed(1)}px, transparent ${r.toFixed(1)}px)`;

    this.revealEl.style.maskImage = maskVal;
    this.revealEl.style.webkitMaskImage = maskVal;
    this.revealEl.style.opacity = (Math.sin(p * Math.PI) * 0.92).toFixed(3);

    if (p >= 1) {
      this.revealAnim = null;
      this.revealEl.style.opacity = '0';
    }
  }

  startLoop() {
    const tick = (now) => {
      if (this.isVisible) {
        // 1. Cubic-bezier glide tween
        if (this.glide) {
          const elapsed = now - this.glide.start;
          const t = this.glide.dur > 0 ? dialClamp(elapsed / this.glide.dur, 0, 1) : 1;
          const k = this.glideEase(t);
          this.pos = this.glide.from + (this.glide.to - this.glide.from) * k;
          if (t >= 1) {
            this.pos = this.visibleCards.length === 2
              ? dialClamp(Math.round(this.glide.to), 0, 1)
              : this.wrapIndex(Math.round(this.glide.to));
            this.glide = null;
          }
        }

        // 2. Smooth 3D tilt lerp
        this.tiltX += (this.tiltTargetX - this.tiltX) * 0.14;
        this.tiltY += (this.tiltTargetY - this.tiltY) * 0.14;

        // 3. Autoplay ticker (pauses while hovering, dragging, or gliding)
        if (
          this.isAutoPlaying &&
          !this.isHoveringStage &&
          !this.isDragging &&
          !this.glide &&
          this.visibleCards.length > 1 &&
          now - this.lastAutoTick >= this.AUTO_MS
        ) {
          this.step(1);
        }

        // 4. Layout cards + feathered reveal wash
        this.layoutCards(now);
        this.updateRevealWash(now);
      }

      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
}

function initStrideProjectCarousel() {
  const stage = document.getElementById('catalogStrideStage');
  if (!stage) return;
  window.__catalogCarousel = new StrideProjectCarousel(stage);
}

/* ==========================================================================
   Application Bootstrap (After all classes and registries are declared)
   ========================================================================== */
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootApplication);
} else {
  bootApplication();
}

window.testConnection = async function testConnection() {
  try {
    const { data, error } = await window.supabaseClient
      .from('profiles').select('id, full_name, nickname, bio')
      .order('id', { ascending: true }).limit(1).maybeSingle();
    if (error) throw error;
    if (!data) return console.warn("⚠️ ไม่พบแถวที่อ่านได้ใน profiles");
    console.log("✅ เชื่อมต่อ Supabase สำเร็จ");
    console.log("✅ อ่านข้อมูลจากตาราง profiles สำเร็จ");
    console.log(data);
  } catch (error) {
    console.error("❌ เชื่อมต่อหรืออ่านข้อมูลไม่สำเร็จ", error.message);
  }
};
window.testConnection();

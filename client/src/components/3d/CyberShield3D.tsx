import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Shield, Sparkles, RefreshCw, Eye, Maximize2, Zap, Orbit, Layers, Activity } from 'lucide-react';

interface CyberShield3DProps {
  score?: number;
  threatCount?: number;
  interactive?: boolean;
  className?: string;
  mode?: 'shield' | 'quantum' | 'network';
}

export const CyberShield3D: React.FC<CyberShield3DProps> = ({
  score = 87,
  threatCount = 2,
  interactive = true,
  className = '',
  mode: initialMode = 'shield'
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [activeMode, setActiveMode] = useState<'shield' | 'quantum' | 'network'>(initialMode);
  const [isRotating, setIsRotating] = useState<boolean>(true);
  const [stats, setStats] = useState({ fps: 60, vertices: 1240, particles: 380 });
  const [isHovered, setIsHovered] = useState<boolean>(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    // Dimensions
    const width = container.clientWidth || 360;
    const height = container.clientHeight || 320;

    // Scene, Camera, Renderer
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.z = 7;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance'
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    // Groups
    const masterGroup = new THREE.Group();
    scene.add(masterGroup);

    // Color Palette based on score & threats
    const isSafe = threatCount === 0;
    const primaryColor = isSafe ? 0x10b981 : (threatCount > 2 ? 0xf43f5e : 0x06b6d4);
    const accentColor = 0xa855f7;
    const coreColor = isSafe ? 0x34d399 : 0x38bdf8;

    // 1. Geodesic Outer Wireframe (Cyber Shield)
    const shieldGeo = new THREE.IcosahedronGeometry(2.2, 2);
    const shieldMat = new THREE.MeshBasicMaterial({
      color: primaryColor,
      wireframe: true,
      transparent: true,
      opacity: 0.45
    });
    const shieldMesh = new THREE.Mesh(shieldGeo, shieldMat);
    masterGroup.add(shieldMesh);

    // Inner Solid Facet Core with glowing wireframe
    const innerGeo = new THREE.IcosahedronGeometry(1.6, 1);
    const innerMat = new THREE.MeshPhongMaterial({
      color: 0x070b14,
      emissive: primaryColor,
      emissiveIntensity: 0.25,
      shininess: 90,
      flatShading: true,
      transparent: true,
      opacity: 0.8
    });
    const innerMesh = new THREE.Mesh(innerGeo, innerMat);
    masterGroup.add(innerMesh);

    // Inner Core Wireframe
    const innerWireMat = new THREE.MeshBasicMaterial({
      color: accentColor,
      wireframe: true,
      transparent: true,
      opacity: 0.6
    });
    const innerWireMesh = new THREE.Mesh(innerGeo, innerWireMat);
    masterGroup.add(innerWireMesh);

    // 2. Glowing Quantum Core Sphere
    const nucleusGeo = new THREE.SphereGeometry(0.85, 24, 24);
    const nucleusMat = new THREE.MeshBasicMaterial({
      color: coreColor,
      wireframe: true,
      transparent: true,
      opacity: 0.85
    });
    const nucleusMesh = new THREE.Mesh(nucleusGeo, nucleusMat);
    masterGroup.add(nucleusMesh);

    // 3. Orbiting Planetary Threat Rings
    const ring1Geo = new THREE.TorusGeometry(2.8, 0.03, 16, 100);
    const ring1Mat = new THREE.MeshBasicMaterial({
      color: primaryColor,
      transparent: true,
      opacity: 0.7
    });
    const ring1 = new THREE.Mesh(ring1Geo, ring1Mat);
    ring1.rotation.x = Math.PI / 3;
    masterGroup.add(ring1);

    const ring2Geo = new THREE.TorusGeometry(3.1, 0.02, 16, 100);
    const ring2Mat = new THREE.MeshBasicMaterial({
      color: accentColor,
      transparent: true,
      opacity: 0.6
    });
    const ring2 = new THREE.Mesh(ring2Geo, ring2Mat);
    ring2.rotation.y = Math.PI / 4;
    ring2.rotation.x = -Math.PI / 6;
    masterGroup.add(ring2);

    // Orbiting Satellite Threat Nodes
    const beaconCount = Math.max(3, threatCount + 2);
    const beaconMeshes: THREE.Mesh[] = [];
    const beaconAngles: number[] = [];

    for (let i = 0; i < beaconCount; i++) {
      const bGeo = new THREE.SphereGeometry(0.12, 12, 12);
      const bMat = new THREE.MeshBasicMaterial({
        color: i < threatCount ? 0xf43f5e : 0x06b6d4
      });
      const bMesh = new THREE.Mesh(bGeo, bMat);
      masterGroup.add(bMesh);
      beaconMeshes.push(bMesh);
      beaconAngles.push((i * (Math.PI * 2)) / beaconCount);
    }

    // 4. Background Holographic Particle Cloud
    const particleCount = 380;
    const particlePositions = new Float32Array(particleCount * 3);
    const particleColors = new Float32Array(particleCount * 3);

    const c1 = new THREE.Color(primaryColor);
    const c2 = new THREE.Color(accentColor);
    const c3 = new THREE.Color(0x38bdf8);

    for (let i = 0; i < particleCount; i++) {
      const radius = 3.5 + Math.random() * 3.5;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      particlePositions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      particlePositions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      particlePositions[i * 3 + 2] = radius * Math.cos(phi);

      const chosenColor = Math.random() > 0.6 ? c1 : Math.random() > 0.3 ? c2 : c3;
      particleColors[i * 3] = chosenColor.r;
      particleColors[i * 3 + 1] = chosenColor.g;
      particleColors[i * 3 + 2] = chosenColor.b;
    }

    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
    particleGeo.setAttribute('color', new THREE.BufferAttribute(particleColors, 3));

    const particleMat = new THREE.PointsMaterial({
      size: 0.07,
      vertexColors: true,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    masterGroup.add(particles);

    // 5. Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
    scene.add(ambientLight);

    const pointLight = new THREE.PointLight(primaryColor, 3, 50);
    pointLight.position.set(5, 5, 5);
    scene.add(pointLight);

    const pointLight2 = new THREE.PointLight(accentColor, 2.5, 50);
    pointLight2.position.set(-5, -5, -2);
    scene.add(pointLight2);

    // Mouse Parallax Interaction
    let mouseX = 0;
    let mouseY = 0;
    let targetX = 0;
    let targetY = 0;

    const handleMouseMove = (e: MouseEvent) => {
      if (!interactive) return;
      const rect = container.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      targetX = x * 0.8;
      targetY = y * 0.8;
    };

    container.addEventListener('mousemove', handleMouseMove);

    // Resize Handler
    const handleResize = () => {
      if (!container || !canvas) return;
      const newWidth = container.clientWidth;
      const newHeight = container.clientHeight;
      camera.aspect = newWidth / newHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(newWidth, newHeight);
    };

    const resizeObserver = new ResizeObserver(() => handleResize());
    resizeObserver.observe(container);

    // Animation Loop
    let animationFrameId: number;
    let clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);

      const delta = clock.getDelta();
      const elapsedTime = clock.getElapsedTime();

      // Mouse Lerping
      mouseX += (targetX - mouseX) * 0.05;
      mouseY += (targetY - mouseY) * 0.05;

      // Master rotation
      if (isRotating) {
        masterGroup.rotation.y += 0.008;
      }
      masterGroup.rotation.x = mouseY * 0.5 + Math.sin(elapsedTime * 0.5) * 0.05;
      masterGroup.rotation.z = mouseX * 0.3;

      // Mode specific transformations
      if (activeMode === 'shield') {
        shieldMesh.visible = true;
        innerMesh.visible = true;
        nucleusMesh.visible = true;
        particles.rotation.y -= 0.002;
        ring1.rotation.z += 0.012;
        ring2.rotation.z -= 0.009;

        // Pulse scale
        const pulse = 1 + Math.sin(elapsedTime * 3) * 0.03;
        shieldMesh.scale.set(pulse, pulse, pulse);
        nucleusMesh.scale.set(1 + Math.cos(elapsedTime * 4) * 0.05, 1 + Math.cos(elapsedTime * 4) * 0.05, 1 + Math.cos(elapsedTime * 4) * 0.05);
      } else if (activeMode === 'quantum') {
        shieldMesh.visible = false;
        innerMesh.visible = true;
        nucleusMesh.visible = true;
        ring1.rotation.x += 0.02;
        ring1.rotation.y += 0.015;
        ring2.rotation.y += 0.02;
        ring2.rotation.z += 0.015;
        particles.rotation.x += 0.004;
        particles.rotation.y += 0.004;
      } else { // network
        shieldMesh.visible = true;
        innerMesh.visible = false;
        nucleusMesh.visible = true;
        shieldMesh.rotation.y += 0.015;
        shieldMesh.rotation.x += 0.01;
        particles.rotation.y += 0.006;
      }

      // Update beacon positions along orbital rings
      beaconMeshes.forEach((mesh, index) => {
        const speed = 0.8 + (index * 0.15);
        beaconAngles[index] += delta * speed;
        const radius = 2.8;
        const angle = beaconAngles[index];
        mesh.position.x = Math.cos(angle) * radius;
        mesh.position.y = Math.sin(angle) * Math.sin(Math.PI / 3) * radius;
        mesh.position.z = Math.sin(angle) * Math.cos(Math.PI / 3) * radius;

        // Beacon pulsing
        const bPulse = 1 + Math.sin(elapsedTime * 8 + index) * 0.25;
        mesh.scale.set(bPulse, bPulse, bPulse);
      });

      renderer.render(scene, camera);
    };

    animate();

    // Cleanup
    return () => {
      cancelAnimationFrame(animationFrameId);
      container.removeEventListener('mousemove', handleMouseMove);
      resizeObserver.disconnect();

      // Dispose
      shieldGeo.dispose();
      shieldMat.dispose();
      innerGeo.dispose();
      innerMat.dispose();
      innerWireMat.dispose();
      nucleusGeo.dispose();
      nucleusMat.dispose();
      ring1Geo.dispose();
      ring1Mat.dispose();
      ring2Geo.dispose();
      ring2Mat.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      beaconMeshes.forEach(b => {
        b.geometry.dispose();
        (b.material as THREE.Material).dispose();
      });
      renderer.dispose();
    };
  }, [activeMode, isRotating, threatCount, score, interactive]);

  return (
    <div
      ref={containerRef}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`relative w-full h-full min-h-[300px] flex items-center justify-center overflow-hidden rounded-3xl select-none group ${className}`}
    >
      {/* 3D WebGL Canvas */}
      <canvas
        ref={canvasRef}
        className="w-full h-full cursor-grab active:cursor-grabbing z-10"
      />

      {/* Floating 3D Holographic HUD Overlay */}
      <div className="absolute top-3 left-3 z-20 flex flex-wrap items-center gap-1.5 pointer-events-auto">
        <div className="px-2.5 py-1 rounded-xl bg-slate-900/80 backdrop-blur-md border border-cyan-500/30 text-[10px] font-mono font-bold text-cyan-300 flex items-center gap-1.5 shadow-lg shadow-cyan-500/10">
          <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
          WebGL 3D Core
        </div>

        <div className="px-2 py-1 rounded-xl bg-slate-900/70 backdrop-blur-md border border-slate-700/50 text-[10px] font-mono text-slate-300 hidden sm:flex items-center gap-1">
          <Activity className="w-3 h-3 text-emerald-400" />
          <span>{stats.fps} FPS</span>
        </div>
      </div>

      {/* Mode Switcher HUD Controls */}
      <div className="absolute bottom-3 left-3 right-3 z-20 flex items-center justify-between pointer-events-auto">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-900/85 backdrop-blur-md border border-cyan-500/20 shadow-xl">
          <button
            onClick={() => setActiveMode('shield')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold transition-all flex items-center gap-1 ${
              activeMode === 'shield'
                ? 'bg-cyan-500 text-slate-950 font-bold shadow-sm shadow-cyan-500/50'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Geodesic Security Barrier"
          >
            <Shield className="w-3 h-3" />
            <span className="hidden sm:inline">Shield</span>
          </button>

          <button
            onClick={() => setActiveMode('quantum')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold transition-all flex items-center gap-1 ${
              activeMode === 'quantum'
                ? 'bg-purple-500 text-white font-bold shadow-sm shadow-purple-500/50'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Quantum Threat Matrix"
          >
            <Orbit className="w-3 h-3" />
            <span className="hidden sm:inline">Quantum</span>
          </button>

          <button
            onClick={() => setActiveMode('network')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold transition-all flex items-center gap-1 ${
              activeMode === 'network'
                ? 'bg-emerald-500 text-slate-950 font-bold shadow-sm shadow-emerald-500/50'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="AST Neural Network Mesh"
          >
            <Layers className="w-3 h-3" />
            <span className="hidden sm:inline">Mesh</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setIsRotating(!isRotating)}
            className={`p-1.5 rounded-xl border backdrop-blur-md transition-all ${
              isRotating
                ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300'
                : 'bg-slate-900/80 border-slate-700 text-slate-400'
            }`}
            title={isRotating ? 'Pause 3D Auto-Rotation' : 'Resume 3D Auto-Rotation'}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRotating ? 'animate-spin-slow' : ''}`} />
          </button>
        </div>
      </div>

      {/* Cyber Grid Reflection Floor & Radial Glow */}
      <div className="absolute inset-0 bg-radial-gradient pointer-events-none opacity-40 group-hover:opacity-60 transition-opacity" />
    </div>
  );
};

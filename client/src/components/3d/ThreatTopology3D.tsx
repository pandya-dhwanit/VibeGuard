import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { ShieldAlert, AlertTriangle, Info, Terminal, ChevronRight, Activity, Crosshair, Sparkles } from 'lucide-react';
import { Vulnerability } from '../../types';

interface ThreatTopology3DProps {
  vulnerabilities: Vulnerability[];
  onSelectVuln?: (vuln: Vulnerability) => void;
  className?: string;
}

export const ThreatTopology3D: React.FC<ThreatTopology3DProps> = ({
  vulnerabilities,
  onSelectVuln,
  className = ''
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selectedNode, setSelectedNode] = useState<Vulnerability | null>(null);
  const [hoveredNode, setHoveredNode] = useState<Vulnerability | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const width = container.clientWidth || 500;
    const height = container.clientHeight || 380;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.z = 6.8;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    const globeGroup = new THREE.Group();
    scene.add(globeGroup);

    // 1. Holographic Wireframe Sphere
    const sphereRadius = 2.1;
    const sphereGeo = new THREE.SphereGeometry(sphereRadius, 24, 24);
    const sphereMat = new THREE.MeshBasicMaterial({
      color: 0x0ea5e9,
      wireframe: true,
      transparent: true,
      opacity: 0.15
    });
    const sphereMesh = new THREE.Mesh(sphereGeo, sphereMat);
    globeGroup.add(sphereMesh);

    // Inner Glowing Core
    const innerGeo = new THREE.SphereGeometry(sphereRadius * 0.92, 16, 16);
    const innerMat = new THREE.MeshBasicMaterial({
      color: 0x0284c7,
      wireframe: true,
      transparent: true,
      opacity: 0.08
    });
    const innerMesh = new THREE.Mesh(innerGeo, innerMat);
    globeGroup.add(innerMesh);

    // Equatorial & Latitude Rings
    const ringGeo = new THREE.RingGeometry(sphereRadius * 1.02, sphereRadius * 1.04, 64);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.3
    });
    const ring1 = new THREE.Mesh(ringGeo, ringMat);
    ring1.rotation.x = Math.PI / 2;
    globeGroup.add(ring1);

    // Orbiting Scanner Arc
    const arcGeo = new THREE.TorusGeometry(sphereRadius * 1.25, 0.02, 16, 100, Math.PI);
    const arcMat = new THREE.MeshBasicMaterial({
      color: 0xa855f7,
      transparent: true,
      opacity: 0.75
    });
    const scannerArc = new THREE.Mesh(arcGeo, arcMat);
    scannerArc.rotation.y = Math.PI / 4;
    globeGroup.add(scannerArc);

    // 2. Vulnerability Node Markers Plotted in 3D Space
    const nodeMeshes: { mesh: THREE.Mesh; vuln: Vulnerability; basePos: THREE.Vector3 }[] = [];
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    const vulnsToDisplay: Vulnerability[] = vulnerabilities.length > 0
      ? vulnerabilities
      : [
          {
            id: 'mock-1',
            scanId: 'scan-1',
            projectId: 'proj-1',
            title: 'SQL Injection via Search Query',
            severity: 'CRITICAL',
            type: 'SQL_INJECTION',
            file: 'server/src/routes/search.ts',
            line: 42,
            description: 'Unsanitized input concatenated into database query.',
            why: 'Tainted user parameter executes arbitrary SQL commands.',
            risk: 'Database compromise',
            recommendation: 'Use parameterized queries.',
            detectedBy: 'VibeGuard AST',
            status: 'OPEN',
            created_at: new Date().toISOString()
          },
          {
            id: 'mock-2',
            scanId: 'scan-1',
            projectId: 'proj-1',
            title: 'Hardcoded JWT Secret',
            severity: 'HIGH',
            type: 'HARDCODED_CREDENTIALS',
            file: 'server/src/auth/jwt.ts',
            line: 18,
            description: 'Fallback secret key exposed in source.',
            why: 'Keys can be extracted from public repositories.',
            risk: 'Token forgery',
            recommendation: 'Use process.env.JWT_SECRET.',
            detectedBy: 'Secret Scanner',
            status: 'OPEN',
            created_at: new Date().toISOString()
          },
          {
            id: 'mock-3',
            scanId: 'scan-1',
            projectId: 'proj-1',
            title: 'Missing Rate Limiting',
            severity: 'HIGH',
            type: 'MISSING_RATE_LIMITING',
            file: 'server/src/routes/auth.ts',
            line: 27,
            description: 'Login endpoint vulnerable to brute force.',
            why: 'No throttle middleware mounted on auth routes.',
            risk: 'Credential stuffing',
            recommendation: 'Mount express-rate-limit.',
            detectedBy: 'Rule Engine',
            status: 'OPEN',
            created_at: new Date().toISOString()
          },
          {
            id: 'mock-4',
            scanId: 'scan-1',
            projectId: 'proj-1',
            title: 'Session Fixation on Login',
            severity: 'MEDIUM',
            type: 'SESSION_FIXATION',
            file: 'server/src/controllers/login.ts',
            line: 55,
            description: 'Session ID not regenerated upon credential verification.',
            why: 'Session fixation allows attacker to hijack authenticated state.',
            risk: 'Session takeover',
            recommendation: 'Call req.session.regenerate().',
            detectedBy: 'Rule Engine',
            status: 'OPEN',
            created_at: new Date().toISOString()
          }
        ];

    vulnsToDisplay.forEach((v, idx) => {
      // Golden spiral distribution on sphere
      const phi = Math.acos(-1 + (2 * idx) / Math.max(vulnsToDisplay.length, 1));
      const theta = Math.sqrt(Math.max(vulnsToDisplay.length, 1) * Math.PI) * idx;

      const x = sphereRadius * Math.cos(theta) * Math.sin(phi);
      const y = sphereRadius * Math.sin(theta) * Math.sin(phi);
      const z = sphereRadius * Math.cos(phi);

      const color = v.severity === 'CRITICAL' ? 0xf43f5e : v.severity === 'HIGH' ? 0xf59e0b : 0x06b6d4;

      const markerGeo = new THREE.SphereGeometry(0.14, 16, 16);
      const markerMat = new THREE.MeshBasicMaterial({ color });
      const marker = new THREE.Mesh(markerGeo, markerMat);
      marker.position.set(x, y, z);

      // Glowing outer pulse ring for critical & high
      const haloGeo = new THREE.RingGeometry(0.18, 0.26, 16);
      const haloMat = new THREE.MeshBasicMaterial({
        color,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.6
      });
      const halo = new THREE.Mesh(haloGeo, haloMat);
      halo.lookAt(new THREE.Vector3(0, 0, 0));
      marker.add(halo);

      globeGroup.add(marker);
      nodeMeshes.push({ mesh: marker, vuln: v, basePos: new THREE.Vector3(x, y, z) });
    });

    // Ambient floating particles
    const pCount = 200;
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      const r = sphereRadius * 1.3 + Math.random() * 1.5;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      pPos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      pPos[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th);
      pPos[i * 3 + 2] = r * Math.cos(ph);
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const pMat = new THREE.PointsMaterial({
      size: 0.04,
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.5
    });
    const pPoints = new THREE.Points(pGeo, pMat);
    globeGroup.add(pPoints);

    // Mouse Interaction
    let isDragging = false;
    let prevMouseX = 0;
    let prevMouseY = 0;

    const handlePointerDown = (e: MouseEvent) => {
      isDragging = true;
      prevMouseX = e.clientX;
      prevMouseY = e.clientY;
    };

    const handlePointerMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      mouse.x = x;
      mouse.y = y;

      if (isDragging) {
        const deltaX = e.clientX - prevMouseX;
        const deltaY = e.clientY - prevMouseY;
        globeGroup.rotation.y += deltaX * 0.006;
        globeGroup.rotation.x += deltaY * 0.006;
        prevMouseX = e.clientX;
        prevMouseY = e.clientY;
      } else {
        // Raycasting for node hover
        raycaster.setFromCamera(mouse, camera);
        const intersects = raycaster.intersectObjects(nodeMeshes.map(n => n.mesh));
        if (intersects.length > 0) {
          const hitMesh = intersects[0].object as THREE.Mesh;
          const found = nodeMeshes.find(n => n.mesh === hitMesh);
          if (found) {
            setHoveredNode(found.vuln);
            setTooltipPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
          }
        } else {
          setHoveredNode(null);
        }
      }
    };

    const handlePointerUp = () => {
      isDragging = false;
    };

    const handleClick = () => {
      if (hoveredNode) {
        setSelectedNode(hoveredNode);
        if (onSelectVuln) onSelectVuln(hoveredNode);
      }
    };

    container.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('mousemove', handlePointerMove);
    window.addEventListener('mouseup', handlePointerUp);
    container.addEventListener('click', handleClick);

    const handleResize = () => {
      if (!container || !canvas) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const ro = new ResizeObserver(() => handleResize());
    ro.observe(container);

    // Animation Loop
    let animId: number;
    let clock = new THREE.Clock();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      if (!isDragging) {
        globeGroup.rotation.y += 0.004;
      }
      scannerArc.rotation.z += 0.02;

      // Pulse beacon nodes
      nodeMeshes.forEach((item, index) => {
        const pulse = 1 + Math.sin(elapsed * 5 + index) * 0.3;
        item.mesh.scale.set(pulse, pulse, pulse);
      });

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animId);
      container.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('mousemove', handlePointerMove);
      window.removeEventListener('mouseup', handlePointerUp);
      container.removeEventListener('click', handleClick);
      ro.disconnect();

      sphereGeo.dispose();
      sphereMat.dispose();
      innerGeo.dispose();
      innerMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      arcGeo.dispose();
      arcMat.dispose();
      pGeo.dispose();
      pMat.dispose();
      nodeMeshes.forEach(n => {
        n.mesh.geometry.dispose();
        (n.mesh.material as THREE.Material).dispose();
      });
      renderer.dispose();
    };
  }, [vulnerabilities, onSelectVuln, hoveredNode]);

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-[360px] rounded-3xl bg-gradient-to-br from-[#070b14] via-[#0c1222] to-[#060913] border border-cyan-500/20 shadow-2xl overflow-hidden select-none group ${className}`}
    >
      <canvas ref={canvasRef} className="w-full h-full cursor-move" />

      {/* Header HUD */}
      <div className="absolute top-3 left-4 right-4 flex items-center justify-between pointer-events-none z-10">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shadow-md">
            <Crosshair className="w-4 h-4 animate-spin-slow" />
          </div>
          <div>
            <h4 className="text-xs font-mono font-bold text-white flex items-center gap-1.5">
              3D Holographic Threat Topology
              <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 text-[9px]">LIVE</span>
            </h4>
            <p className="text-[10px] font-mono text-slate-400">
              Drag to rotate • Click node to inspect
            </p>
          </div>
        </div>

        <div className="px-2.5 py-1 rounded-xl bg-slate-900/80 backdrop-blur-md border border-slate-700/60 text-[10px] font-mono text-slate-300 flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
          <span>{vulnerabilities.length || 4} Vectors Mapped</span>
        </div>
      </div>

      {/* Floating Hover Tooltip */}
      {hoveredNode && tooltipPos && (
        <div
          className="absolute z-30 pointer-events-none transform -translate-x-1/2 -translate-y-full mb-3 px-3 py-2 rounded-xl bg-slate-900/95 backdrop-blur-md border border-cyan-500/40 shadow-2xl text-xs font-mono text-white transition-all duration-100 max-w-xs"
          style={{ left: `${tooltipPos.x}px`, top: `${tooltipPos.y - 12}px` }}
        >
          <div className="flex items-center gap-1.5 mb-1">
            <span
              className={`w-2 h-2 rounded-full ${
                hoveredNode.severity === 'CRITICAL' ? 'bg-rose-500 animate-ping' : 'bg-amber-500'
              }`}
            />
            <span className="font-bold text-cyan-300">{hoveredNode.type.replace(/_/g, ' ')}</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-300">
              {hoveredNode.severity}
            </span>
          </div>
          <p className="font-semibold text-[11px] text-slate-100 truncate">{hoveredNode.title}</p>
          <p className="text-[10px] text-slate-400 truncate mt-0.5">{hoveredNode.file}:{hoveredNode.line}</p>
        </div>
      )}

      {/* Footer Info HUD */}
      <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-[11px] font-mono pointer-events-none z-10">
        <div className="flex items-center gap-3 text-slate-400">
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-rose-500" /> Critical
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-amber-500" /> High
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-cyan-400" /> Med/Low
          </span>
        </div>

        {selectedNode && (
          <div className="pointer-events-auto px-3 py-1 rounded-xl bg-cyan-500 text-slate-950 font-bold text-xs flex items-center gap-1 shadow-lg shadow-cyan-500/30">
            Selected: {selectedNode.type.replace(/_/g, ' ')}
          </div>
        )}
      </div>
    </div>
  );
};

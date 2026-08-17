"use client";

import React, { useRef, useEffect } from 'react';
import * as THREE from 'three';

export default function Network3D() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    const width = container.clientWidth || 300;
    const height = container.clientHeight || 200;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.z = 22;

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    // Create Nodes (Spheres)
    const nodeCount = 28;
    const nodes: THREE.Mesh[] = [];
    const positions: THREE.Vector3[] = [];
    const velocities: THREE.Vector3[] = [];

    const nodeGeometry = new THREE.SphereGeometry(0.28, 16, 16);
    const nodeMaterial = new THREE.MeshBasicMaterial({ color: 0x06b6d4 });
    const alertMaterial = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
    const warningMaterial = new THREE.MeshBasicMaterial({ color: 0xf59e0b });

    for (let i = 0; i < nodeCount; i++) {
      let mat = nodeMaterial;
      if (i % 7 === 0) mat = alertMaterial;
      else if (i % 4 === 0) mat = warningMaterial;

      const mesh = new THREE.Mesh(nodeGeometry, mat);
      const pos = new THREE.Vector3(
        (Math.random() - 0.5) * 16,
        (Math.random() - 0.5) * 10,
        (Math.random() - 0.5) * 8
      );
      mesh.position.copy(pos);
      scene.add(mesh);
      nodes.push(mesh);
      positions.push(pos);
      velocities.push(
        new THREE.Vector3(
          (Math.random() - 0.5) * 0.015,
          (Math.random() - 0.5) * 0.015,
          (Math.random() - 0.5) * 0.015
        )
      );
    }

    // Line connections geometry
    const maxDistance = 5.2;
    const linesGeometry = new THREE.BufferGeometry();
    const linesMaterial = new THREE.LineBasicMaterial({
      color: 0x6366f1,
      transparent: true,
      opacity: 0.25,
    });
    const lineMesh = new THREE.LineSegments(linesGeometry, linesMaterial);
    scene.add(lineMesh);

    let animationFrameId: number;

    const animate = () => {
      // Update Node Positions
      const linePositions: number[] = [];

      for (let i = 0; i < nodeCount; i++) {
        nodes[i].position.add(velocities[i]);

        // Bounce boundaries
        if (Math.abs(nodes[i].position.x) > 9.5) velocities[i].x *= -1;
        if (Math.abs(nodes[i].position.y) > 6) velocities[i].y *= -1;
        if (Math.abs(nodes[i].position.z) > 5) velocities[i].z *= -1;

        // Connect nearby nodes
        for (let j = i + 1; j < nodeCount; j++) {
          const dist = nodes[i].position.distanceTo(nodes[j].position);
          if (dist < maxDistance) {
            linePositions.push(nodes[i].position.x, nodes[i].position.y, nodes[i].position.z);
            linePositions.push(nodes[j].position.x, nodes[j].position.y, nodes[j].position.z);
          }
        }
      }

      linesGeometry.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
      linesGeometry.computeBoundingSphere();

      scene.rotation.y += 0.0015;
      scene.rotation.x += 0.0008;

      renderer.render(scene, camera);
      animationFrameId = requestAnimationFrame(animate);
    };

    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, []);

  return (
    <div className="relative w-full h-full min-h-[220px] rounded-xl overflow-hidden bg-slate-950/60 border border-slate-800/80 p-2">
      <div className="absolute top-3 left-3 z-10 flex items-center gap-2">
        <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
        <span className="text-[11px] font-mono font-semibold tracking-wider text-cyan-400 uppercase">
          3D Security Topology Graph
        </span>
      </div>
      <div ref={containerRef} className="w-full h-full min-h-[200px]" />
    </div>
  );
}

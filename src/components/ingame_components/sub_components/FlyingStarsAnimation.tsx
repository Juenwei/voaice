import React, { useState, useEffect, useRef } from 'react';
import { playStarChime } from '../../../utils/SoundEffects';
import { FlyingStarSvg } from '../../../data/game_mock/SampleIllustration';

export interface FlyingStarOrigin {
  x: number;
  y: number;
}

export interface FlyingStarsEventDetail {
  starCount: number;
  origin?: FlyingStarOrigin;
}

/**
 * Global trigger function to launch flying stars animation towards the HeaderBar.
 * @param starCount Number of stars to spawn and fly (e.g. 1 to 5)
 * @param origin Optional screen coordinate {x, y} to spawn from. Defaults to screen center + scatter.
 */
export function playFlyingStarsAnimation(starCount: number, origin?: FlyingStarOrigin) {
  if (typeof window === 'undefined') return;
  const count = Math.max(1, Math.min(starCount, 12));
  window.dispatchEvent(
    new CustomEvent<FlyingStarsEventDetail>('trigger-flying-stars', {
      detail: { starCount: count, origin }
    })
  );
}

interface ActiveStar {
  id: string;
  index: number;
  startTime: number;
  duration: number;
  startX: number;
  startY: number;
  controlX: number;
  controlY: number;
  destX: number;
  destY: number;
  hasArrived: boolean;
}

interface Particle {
  id: string;
  x: number;
  y: number;
  size: number;
  opacity: number;
  color: string;
}

interface PoofEffect {
  id: string;
  x: number;
  y: number;
}

export const FlyingStarsOverlay: React.FC = () => {
  const [stars, setStars] = useState<ActiveStar[]>([]);
  const [particles, setParticles] = useState<Particle[]>([]);
  const [poofs, setPoofs] = useState<PoofEffect[]>([]);

  const starsRef = useRef<ActiveStar[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const animFrameRef = useRef<number | null>(null);
  const lastTrailTimeRef = useRef<number>(0);

  // Synchronize ref with state for animation loop
  starsRef.current = stars;
  particlesRef.current = particles;

  // Listen for trigger events
  useEffect(() => {
    const handleTrigger = (e: Event) => {
      const customEvent = e as CustomEvent<FlyingStarsEventDetail>;
      const { starCount, origin } = customEvent.detail;

      // Determine destination target coordinates (HeaderBar StarCount or Profile Pill)
      let targetX = 140;
      let targetY = 32;

      const starCountElem = document.getElementById('header-star-count');
      const profilePillElem = document.getElementById('child-profile-pill');
      const destElem = starCountElem || profilePillElem;

      if (destElem) {
        const rect = destElem.getBoundingClientRect();
        targetX = rect.left + rect.width / 2;
        targetY = rect.top + rect.height / 2;
      }

      // Default origin is screen center if not provided
      const defaultOriginX = window.innerWidth / 2;
      const defaultOriginY = window.innerHeight / 2;
      const baseX = origin ? origin.x : defaultOriginX;
      const baseY = origin ? origin.y : defaultOriginY;

      const now = performance.now();
      const newStars: ActiveStar[] = [];

      for (let i = 0; i < starCount; i++) {
        // Add random scatter vector distance to spawn origin (+- 35px)
        const angle = Math.random() * Math.PI * 2;
        const scatterDist = 15 + Math.random() * 35;
        const startX = baseX + Math.cos(angle) * scatterDist;
        const startY = baseY + Math.sin(angle) * scatterDist;

        // Curved arc control point (arcs upwards and slightly bows outward)
        const midX = (startX + targetX) / 2;
        // const midY = (startY + targetY) / 2;
        const curvatureOffset = 70 + Math.random() * 60;
        const controlX = midX + (Math.random() - 0.5) * 80;
        const controlY = Math.min(startY, targetY) - curvatureOffset;

        // Staggered launch by 130ms intervals
        const launchDelay = i * 130;
        const duration = 750 + Math.random() * 80; // 750-830ms flight time

        newStars.push({
          id: `star-${now}-${i}-${Math.random()}`,
          index: i,
          startTime: now + launchDelay,
          duration,
          startX,
          startY,
          controlX,
          controlY,
          destX: targetX,
          destY: targetY,
          hasArrived: false
        });
      }

      setStars((prev) => [...prev, ...newStars]);
    };

    window.addEventListener('trigger-flying-stars', handleTrigger);
    return () => {
      window.removeEventListener('trigger-flying-stars', handleTrigger);
    };
  }, []);

  // Animation frame loop for 60fps trajectory & particle decay
  useEffect(() => {
    let isRunning = true;

    const tick = (now: number) => {
      if (!isRunning) return;

      const currentStars = starsRef.current;
      const currentParticles = particlesRef.current;

      if (currentStars.length === 0 && currentParticles.length === 0) {
        animFrameRef.current = requestAnimationFrame(tick);
        return;
      }

      const updatedStars: ActiveStar[] = [];
      const newParticles: Particle[] = [];
      const arrivingStars: ActiveStar[] = [];

      // Update flying stars
      const shouldSpawnTrail = now - lastTrailTimeRef.current > 24; // Trail particle every ~24ms
      if (shouldSpawnTrail) {
        lastTrailTimeRef.current = now;
      }

      for (const star of currentStars) {
        if (now < star.startTime) {
          // Waiting for staggered launch
          updatedStars.push(star);
          continue;
        }

        const elapsed = now - star.startTime;
        const progress = Math.min(1, elapsed / star.duration);

        if (progress >= 1) {
          // Reached destination!
          arrivingStars.push(star);
        } else {
          updatedStars.push(star);

          // Calculate current Bézier point
          const t = progress;
          const invT = 1 - t;
          const curX = invT * invT * star.startX + 2 * invT * t * star.controlX + t * t * star.destX;
          const curY = invT * invT * star.startY + 2 * invT * t * star.controlY + t * t * star.destY;

          // Size lerps from 40px down to 4px (10% of size)
          const curSize = 40 * (1 - 0.9 * t);

          // Emit particle trail
          if (shouldSpawnTrail && t > 0.05 && t < 0.95) {
            newParticles.push({
              id: `p-${now}-${Math.random()}`,
              x: curX + (Math.random() - 0.5) * (curSize * 0.4),
              y: curY + (Math.random() - 0.5) * (curSize * 0.4),
              size: Math.max(3, curSize * 0.4),
              opacity: 0.9,
              color: Math.random() > 0.3 ? '#fcd34d' : '#f59e0b'
            });
          }
        }
      }

      // Handle newly arrived stars
      if (arrivingStars.length > 0) {
        for (const arrivedStar of arrivingStars) {
          // Play arrival audio chime
          playStarChime(arrivedStar.index % 4);

          // Spawn arrival poof flash at destination
          setPoofs((prev) => [
            ...prev,
            {
              id: `poof-${now}-${arrivedStar.index}`,
              x: arrivedStar.destX,
              y: arrivedStar.destY
            }
          ]);

          // Dispatch star-arrived event for HeaderBar blobbing and floating +1
          window.dispatchEvent(
            new CustomEvent('star-arrived', {
              detail: {
                starIndex: arrivedStar.index,
                destX: arrivedStar.destX,
                destY: arrivedStar.destY
              }
            })
          );
        }
      }

      // Update particle decay
      const updatedParticles = currentParticles
        .map((p) => ({
          ...p,
          opacity: p.opacity - 0.045,
          size: p.size * 0.94
        }))
        .filter((p) => p.opacity > 0.05 && p.size > 0.8)
        .concat(newParticles);

      setStars(updatedStars);
      setParticles(updatedParticles);

      animFrameRef.current = requestAnimationFrame(tick);
    };

    animFrameRef.current = requestAnimationFrame(tick);

    return () => {
      isRunning = false;
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, []);

  // Auto clean up poofs after 400ms
  useEffect(() => {
    if (poofs.length === 0) return;
    const timer = setTimeout(() => {
      setPoofs([]);
    }, 450);
    return () => clearTimeout(timer);
  }, [poofs]);

  const now = performance.now();

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-50 overflow-hidden select-none"
    >
      {/* 1. Particle Trails */}
      {particles.map((p) => (
        <div
          key={p.id}
          className="absolute rounded-full pointer-events-none"
          style={{
            left: `${p.x}px`,
            top: `${p.y}px`,
            width: `${p.size}px`,
            height: `${p.size}px`,
            backgroundColor: p.color,
            opacity: p.opacity,
            transform: 'translate(-50%, -50%)',
            boxShadow: `0 0 ${p.size * 2}px ${p.color}`,
            filter: 'blur(0.5px)'
          }}
        />
      ))}

      {/* 2. Flying Stars (lerping size from 40px down to 4px) */}
      {stars.map((star) => {
        if (now < star.startTime) return null;

        const elapsed = now - star.startTime;
        const t = Math.min(1, Math.max(0, elapsed / star.duration));
        const invT = 1 - t;

        // Quadratic Bézier formula
        const curX = invT * invT * star.startX + 2 * invT * t * star.controlX + t * t * star.destX;
        const curY = invT * invT * star.startY + 2 * invT * t * star.controlY + t * t * star.destY;

        // Lerp size from 40px (at t=0) down to 4px (10% of size at t=1)
        const sizePx = 40 * (1 - 0.9 * t);

        // Rotation spin while flying
        const rotation = t * 720;

        return (
          <div
            key={star.id}
            className="absolute pointer-events-none flex items-center justify-center"
            style={{
              left: `${curX}px`,
              top: `${curY}px`,
              width: `${sizePx}px`,
              height: `${sizePx}px`,
              transform: `translate(-50%, -50%) rotate(${rotation}deg)`,
              filter: `drop-shadow(0 0 ${Math.max(4, sizePx * 0.4)}px rgba(254, 166, 25, 0.95)) drop-shadow(0 0 4px #ffe27a)`
            }}
          >
            <FlyingStarSvg />
          </div>
        );
      })}

      {/* 3. Arrival Poofs / Disappearing Sparkles */}
      {poofs.map((poof) => (
        <div
          key={poof.id}
          className="absolute pointer-events-none anim-star-poof"
          style={{
            left: `${poof.x}px`,
            top: `${poof.y}px`,
            width: '32px',
            height: '32px'
          }}
        >
          <div className="w-full h-full rounded-full bg-amber-400 blur-sm opacity-80" />
        </div>
      ))}
    </div>
  );
};

'use client';

/**
 * useCubeAnimation Hook
 *
 * Manages the animation state for cube rotations.
 * Handles smooth animations with easing for face rotations.
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import { Move } from '@/lib/cube/moves';
import { RotationAnimation, getRotationSpec, easeInOutCubic } from '@/lib/three/rotation';

interface AnimationState {
  currentAnimation: RotationAnimation | null;
  queue: Move[];
}

export function useCubeAnimation(animationSpeed: number = 300) {
  const [animationState, setAnimationState] = useState<AnimationState>({
    currentAnimation: null,
    queue: [],
  });

  const animationRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);

  /**
   * Add moves to the animation queue
   */
  const queueMoves = useCallback((moves: Move[]) => {
    setAnimationState(prev => ({
      ...prev,
      queue: [...prev.queue, ...moves],
    }));
  }, []);

  /**
   * Clear all animations
   */
  const clearAnimations = useCallback(() => {
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
      animationRef.current = null;
    }
    setAnimationState({
      currentAnimation: null,
      queue: [],
    });
  }, []);

  /**
   * Skip to the end of current animation
   */
  const skipAnimation = useCallback(() => {
    if (animationState.currentAnimation) {
      setAnimationState(prev => ({
        currentAnimation: prev.currentAnimation ? {
          ...prev.currentAnimation,
          progress: 1,
        } : null,
        queue: prev.queue,
      }));
    }
  }, [animationState.currentAnimation]);

  /**
   * Animation loop
   */
  useEffect(() => {
    const animate = (timestamp: number) => {
      setAnimationState(prev => {
        // If no current animation, start the next one in queue
        if (!prev.currentAnimation && prev.queue.length > 0) {
          const [nextMove, ...remainingQueue] = prev.queue;
          startTimeRef.current = timestamp;

          return {
            currentAnimation: {
              move: nextMove,
              progress: 0,
              spec: getRotationSpec(nextMove),
            },
            queue: remainingQueue,
          };
        }

        // If animation in progress, update it
        if (prev.currentAnimation) {
          const elapsed = timestamp - startTimeRef.current;
          const rawProgress = Math.min(elapsed / animationSpeed, 1);
          const easedProgress = easeInOutCubic(rawProgress);

          if (rawProgress >= 1) {
            // Animation complete
            return {
              currentAnimation: null,
              queue: prev.queue,
            };
          }

          return {
            currentAnimation: {
              ...prev.currentAnimation,
              progress: easedProgress,
            },
            queue: prev.queue,
          };
        }

        return prev;
      });

      animationRef.current = requestAnimationFrame(animate);
    };

    animationRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [animationSpeed]);

  return {
    currentAnimation: animationState.currentAnimation,
    queueLength: animationState.queue.length,
    queueMoves,
    clearAnimations,
    skipAnimation,
    isAnimating: animationState.currentAnimation !== null || animationState.queue.length > 0,
  };
}

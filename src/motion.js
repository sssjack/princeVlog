import { useCallback, useEffect, useRef } from 'react';

export function prefersReducedMotion() {
  try {
    return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
  } catch {
    return false;
  }
}

export function createTiltHandlers(maxDeg = 6.5) {
  return {
    onPointerMove(event) {
      if (event.pointerType !== 'mouse' || prefersReducedMotion()) return;
      const el = event.currentTarget;
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const px = (event.clientX - rect.left) / rect.width;
      const py = (event.clientY - rect.top) / rect.height;
      const rx = ((0.5 - py) * maxDeg * 2).toFixed(2);
      const ry = ((px - 0.5) * maxDeg * 2).toFixed(2);
      el.style.setProperty('--rx', `${rx}deg`);
      el.style.setProperty('--ry', `${ry}deg`);
      el.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
      el.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
      el.style.setProperty('--glare', '1');
      el.dataset.tilting = 'true';
    },
    onPointerLeave(event) {
      const el = event.currentTarget;
      el.style.setProperty('--rx', '0deg');
      el.style.setProperty('--ry', '0deg');
      el.style.setProperty('--glare', '0');
      delete el.dataset.tilting;
    },
  };
}

export function createSpotlightHandlers() {
  return {
    onPointerMove(event) {
      if (event.pointerType !== 'mouse' || prefersReducedMotion()) return;
      const el = event.currentTarget;
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = ((event.clientX - rect.left) / rect.width) * 100;
      const y = ((event.clientY - rect.top) / rect.height) * 100;
      el.style.setProperty('--mx', `${x.toFixed(1)}%`);
      el.style.setProperty('--my', `${y.toFixed(1)}%`);
      el.style.setProperty('--spot', '1');
    },
    onPointerLeave(event) {
      event.currentTarget.style.setProperty('--spot', '0');
    },
  };
}

export function useReveal(delay = 0) {
  const observerRef = useRef(null);

  useEffect(() => () => {
    observerRef.current?.disconnect();
    observerRef.current = null;
  }, []);

  return useCallback((node) => {
    observerRef.current?.disconnect();
    observerRef.current = null;
    if (!node) return;

    if (delay) {
      node.style.setProperty('--reveal-delay', `${delay}ms`);
    }

    if (prefersReducedMotion() || typeof IntersectionObserver === 'undefined') {
      node.classList.add('is-revealed');
      return;
    }

    const rect = node.getBoundingClientRect();
    const viewH = window.innerHeight || 900;
    if (rect.top <= viewH * 0.98) {
      node.classList.add('is-revealed');
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          node.classList.add('is-revealed');
          observer.unobserve(node);
        }
      },
      { threshold: 0.01, rootMargin: '40px 0px -16px 0px' }
    );
    observer.observe(node);
    observerRef.current = observer;
  }, [delay]);
}

export function useCursorGlow(ref) {
  useEffect(() => {
    const node = ref.current;
    if (!node || prefersReducedMotion()) return undefined;
    const fine = window.matchMedia?.('(pointer: fine)')?.matches;
    if (!fine) return undefined;

    let targetX = -400;
    let targetY = -400;
    let currentX = -400;
    let currentY = -400;
    let visible = false;
    let rafId = 0;

    const tick = () => {
      currentX += (targetX - currentX) * 0.14;
      currentY += (targetY - currentY) * 0.14;
      node.style.transform = `translate3d(${currentX - 240}px, ${currentY - 240}px, 0)`;
      if (Math.abs(targetX - currentX) > 0.35 || Math.abs(targetY - currentY) > 0.35) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const schedule = () => {
      if (!rafId) rafId = window.requestAnimationFrame(tick);
    };

    const onMove = (event) => {
      if (event.pointerType && event.pointerType !== 'mouse') return;
      targetX = event.clientX;
      targetY = event.clientY;
      if (!visible) {
        visible = true;
        currentX = targetX;
        currentY = targetY;
        node.style.opacity = '1';
      }
      schedule();
    };

    const onLeave = () => {
      visible = false;
      node.style.opacity = '0';
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    window.addEventListener('blur', onLeave);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('blur', onLeave);
    };
  }, [ref]);
}

import { useEffect } from 'react';

const scrollKeys = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ']);

export default function useInteractionMotion(page, enabled) {
  useEffect(() => {
    if (!enabled) return;
    const root = page.current;
    let frame = 0;
    let pressed;
    let releaseTimer = 0;

    function cancel() {
      cancelAnimationFrame(frame);
      frame = 0;
    }

    function clearPress() {
      window.clearTimeout(releaseTimer);
      releaseTimer = 0;
      pressed?.control.removeAttribute('data-pressed');
      pressed = null;
    }

    function press(event) {
      cancel();
      if (!event.isPrimary || event.button !== 0) return;
      const control = event.target.closest?.('a[href], button, summary');
      if (!control || !root.contains(control) || control.matches(':disabled, [aria-disabled="true"]')) return;
      clearPress();
      pressed = { control, pointer: event.pointerId, started: performance.now() };
      control.setAttribute('data-pressed', '');
    }

    function release(event) {
      if (!pressed || pressed.pointer !== event.pointerId) return;
      if (event.type === 'pointercancel') clearPress();
      else releaseTimer = window.setTimeout(clearPress, Math.max(0, 70 - (performance.now() - pressed.started)));
    }

    function navigate(event) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target.closest?.('a[href^="#"]');
      if (!link || link.matches('.skip-link, [download], [target]:not([target="_self"])')) return;
      const target = document.getElementById(link.hash.slice(1));
      if (!target) return;

      try {
        if (window.location.hash !== link.hash) window.history.pushState(null, '', link.hash);
      } catch {
        return;
      }
      event.preventDefault();
      cancel();

      const keyboard = event.detail === 0;
      let start, from, to, duration;
      function step(now) {
        if (start === undefined) {
          start = now;
          from = window.scrollY;
          const pageElement = document.documentElement;
          const padding = parseFloat(getComputedStyle(pageElement).scrollPaddingTop) || 0;
          const offset = target.id === 'top' ? 0 : from + target.getBoundingClientRect().top - padding;
          to = Math.max(0, Math.min(pageElement.scrollHeight - window.innerHeight, offset));
          duration = Math.min(320, 175 + Math.abs(to - from) * 0.055);
        }
        const progress = Math.abs(to - from) < 1 ? 1 : Math.min(1, (now - start) / duration);
        const eased = progress * progress * (3 - 2 * progress);
        window.scrollTo(0, from + (to - from) * eased);
        if (progress < 1) {
          frame = requestAnimationFrame(step);
        } else {
          frame = 0;
          if (keyboard && target !== document.body) {
            target.tabIndex = -1;
            target.focus({ preventScroll: true });
          }
        }
      }
      frame = requestAnimationFrame(step);
    }

    function cancelOnScrollKey(event) {
      if (scrollKeys.has(event.key)) cancel();
    }

    root.addEventListener('click', navigate);
    window.addEventListener('wheel', cancel, { passive: true });
    window.addEventListener('pointerdown', press, { passive: true });
    window.addEventListener('pointerup', release, { passive: true });
    window.addEventListener('pointercancel', release, { passive: true });
    window.addEventListener('blur', clearPress);
    document.documentElement.addEventListener('pointerleave', clearPress);
    window.addEventListener('keydown', cancelOnScrollKey);
    window.addEventListener('popstate', cancel);
    return () => {
      cancel();
      clearPress();
      root.removeEventListener('click', navigate);
      window.removeEventListener('wheel', cancel);
      window.removeEventListener('pointerdown', press);
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', release);
      window.removeEventListener('blur', clearPress);
      document.documentElement.removeEventListener('pointerleave', clearPress);
      window.removeEventListener('keydown', cancelOnScrollKey);
      window.removeEventListener('popstate', cancel);
    };
  }, [enabled, page]);
}

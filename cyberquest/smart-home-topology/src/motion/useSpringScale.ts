import { useEffect, useRef } from 'react';
/** Small damped spring: DOM-only SVG transform updates, never React state per frame. */
export function useSpringScale(target: number, reduced: boolean) {
  const ref = useRef<SVGGElement>(null);
  const position = useRef(1);
  const velocity = useRef(0);
  useEffect(() => {
    if (!ref.current) return;
    if (reduced || typeof requestAnimationFrame !== 'function') {
      position.current = target; velocity.current = 0;
      ref.current.setAttribute('transform', `scale(${target})`);
      return;
    }
    let frame = 0, previous = 0;
    const tick = (time: number) => {
      const dt = previous ? Math.min((time - previous) / 1000, .032) : 1 / 60;
      previous = time;
      velocity.current += ((target - position.current) * 290 - velocity.current * 25) * dt;
      position.current += velocity.current * dt;
      const settled = Math.abs(target - position.current) < .001 && Math.abs(velocity.current) < .005;
      ref.current?.setAttribute('transform', `scale(${settled ? target : position.current})`);
      if (!settled) frame = requestAnimationFrame(tick);
      else { position.current = target; velocity.current = 0; }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, reduced]);
  return ref;
}

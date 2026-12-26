import { useEffect, useRef, useState } from 'react';

// Masked line/block reveal: content rises from behind an overflow mask
// with a long expo ease when it enters the viewport (once).
export function Reveal({ children, delay = 0, className = '', as: Tag = 'div' }) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return undefined;
    const io = new IntersectionObserver(([en]) => {
      if (en.isIntersecting) { setInView(true); io.disconnect(); }
    }, { threshold: 0.2, rootMargin: '0px 0px -8% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <Tag ref={ref} className={`rv-mask ${inView ? 'is-in' : ''} ${className}`}>
      <span className="rv-inner" style={{ transitionDelay: `${delay}ms` }}>{children}</span>
    </Tag>
  );
}

// Magnetic hover: element leans toward the cursor, springs back on leave.
export function Magnetic({ children, strength = 0.32, className = '' }) {
  const ref = useRef(null);
  const onMove = (e) => {
    const el = ref.current; if (!el) return;
    const r = el.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    el.style.transition = 'transform .18s cubic-bezier(.19,1,.22,1)';
    el.style.transform = `translate(${dx * strength}px, ${dy * strength}px)`;
  };
  const onLeave = () => {
    const el = ref.current; if (!el) return;
    el.style.transition = 'transform .55s cubic-bezier(.19,1,.22,1)';
    el.style.transform = 'translate(0,0)';
  };
  return <div ref={ref} className={`magnetic ${className}`} onPointerMove={onMove} onPointerLeave={onLeave}>{children}</div>;
}

import { useRef } from 'react';

// Tilts toward the mouse, like a card on a table. Only reacts to a real mouse.
export default function TiltCard({ children, className = '', max = 6 }) {
  const ref = useRef(null);

  function handleMove(event) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const box = ref.current.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width - 0.5; // -0.5 (left) to 0.5 (right)
    const y = (event.clientY - box.top) / box.height - 0.5; // -0.5 (top) to 0.5 (bottom)

    ref.current.style.transform =
      'perspective(800px) rotateX(' + -y * max + 'deg) rotateY(' + x * max + 'deg) translateY(-3px)';
  }

  function handleLeave() {
    ref.current.style.transform = ''; // go back to the resting style from the class
  }

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={'transition-transform duration-200 ease-out will-change-transform ' + className}
    >
      {children}
    </div>
  );
}
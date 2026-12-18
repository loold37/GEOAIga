import React, { useEffect, useState } from 'react';
import { sfx } from '../../utils/sfx';

interface TypewriterTextProps {
  text: string;
  speedMs?: number;
  className?: string;
}

export const TypewriterText: React.FC<TypewriterTextProps> = ({
  text,
  speedMs = 24,
  className = '',
}) => {
  const [visibleCount, setVisibleCount] = useState(0);

  useEffect(() => {
    setVisibleCount(0);
    if (!text) return;

    let idx = 0;
    const timer = window.setInterval(() => {
      idx += 1;
      setVisibleCount(idx);
      if (idx % 3 === 1) {
        sfx.playTypeTick();
      }
      if (idx >= text.length) {
        window.clearInterval(timer);
      }
    }, speedMs);

    return () => window.clearInterval(timer);
  }, [text, speedMs]);

  const isDone = visibleCount >= text.length;

  return (
    <span
      onClick={() => setVisibleCount(text.length)}
      title={!isDone ? '클릭하여 대사 전체 보기' : undefined}
      className={`cursor-pointer ${className}`}
    >
      {text.slice(0, visibleCount)}
      {!isDone && <span className="ml-0.5 inline-block h-4 w-1.5 animate-pulse bg-[#4a2e1b]/60 align-middle" />}
    </span>
  );
};

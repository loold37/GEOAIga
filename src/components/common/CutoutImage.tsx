import React, { useEffect, useState } from 'react';
import { processSpriteCutout } from '../../utils/chromaKey';

interface CutoutImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  alt: string;
}

export const CutoutImage: React.FC<CutoutImageProps> = ({ src, alt, className, ...rest }) => {
  const [resolvedSrc, setResolvedSrc] = useState<string>(src);

  useEffect(() => {
    let cancelled = false;
    processSpriteCutout(src).then((processed) => {
      if (!cancelled) {
        setResolvedSrc(processed);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [src]);

  return <img src={resolvedSrc} alt={alt} draggable={false} className={className} {...rest} />;
};

import React, { useEffect, useState } from 'react';
import { assetUrl } from '../../utils/assetUrl';
import { processSpriteCutout } from '../../utils/chromaKey';

interface CutoutImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  alt: string;
}

export const CutoutImage: React.FC<CutoutImageProps> = ({ src, alt, className, ...rest }) => {
  const normalizedSrc = assetUrl(src);
  const [resolvedSrc, setResolvedSrc] = useState<string>(normalizedSrc);

  useEffect(() => {
    let cancelled = false;
    setResolvedSrc(normalizedSrc);
    processSpriteCutout(normalizedSrc).then((processed) => {
      if (!cancelled) {
        setResolvedSrc(processed);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [normalizedSrc]);

  return <img src={resolvedSrc} alt={alt} draggable={false} className={className} {...rest} />;
};

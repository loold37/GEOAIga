const processedCache = new Map<string, string>();

export function processSpriteCutout(src: string): Promise<string> {
  const cached = processedCache.get(src);
  if (cached) return Promise.resolve(cached);

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = img.naturalWidth;
        const h = img.naturalHeight;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(src);
          return;
        }

        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, w, h);
        const data = imageData.data;

        const cornerAlpha = data[3];
        if (cornerAlpha < 12) {
          for (let i = 0; i < data.length; i += 4) {
            const a = data[i + 3];
            if (a < 16) {
              data[i + 3] = 0;
            } else if (data[i] > 210 && data[i + 2] > 195 && data[i + 1] < 90) {
              data[i + 3] = 0;
            }
          }
          ctx.putImageData(imageData, 0, 0);
          const out = canvas.toDataURL('image/webp', 0.94);
          processedCache.set(src, out);
          resolve(out);
          return;
        }

        const kr = data[0];
        const kg = data[1];
        const kb = data[2];
        const visited = new Uint8Array(w * h);
        const queue = new Int32Array(w * h);
        let head = 0;
        let tail = 0;

        const pushIfMatch = (x: number, y: number) => {
          if (x < 0 || x >= w || y < 0 || y >= h) return;
          const idx = y * w + x;
          if (visited[idx]) return;
          const p = idx * 4;
          const dist =
            Math.abs(data[p] - kr) + Math.abs(data[p + 1] - kg) + Math.abs(data[p + 2] - kb);
          if (dist < 105) {
            visited[idx] = 1;
            queue[tail++] = idx;
          }
        };

        for (let x = 0; x < w; x++) {
          pushIfMatch(x, 0);
          pushIfMatch(x, h - 1);
        }
        for (let y = 0; y < h; y++) {
          pushIfMatch(0, y);
          pushIfMatch(w - 1, y);
        }

        while (head < tail) {
          const curr = queue[head++];
          const p = curr * 4;
          data[p + 3] = 0;
          const cx = curr % w;
          const cy = (curr - cx) / w;
          pushIfMatch(cx + 1, cy);
          pushIfMatch(cx - 1, cy);
          pushIfMatch(cx, cy + 1);
          pushIfMatch(cx, cy - 1);
        }

        ctx.putImageData(imageData, 0, 0);
        const out = canvas.toDataURL('image/webp', 0.94);
        processedCache.set(src, out);
        resolve(out);
      } catch {
        resolve(src);
      }
    };
    img.onerror = () => resolve(src);
    img.src = src;
  });
}

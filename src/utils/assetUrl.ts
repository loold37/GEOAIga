/**
 * 로컬 개발('/')과 GitHub Pages 서브경로('/GEOAIga/') 양쪽에서
 * 정적 이미지·스프라이트 경로가 깨지지 않도록 BASE_URL을 안전하게 결합합니다.
 */
export function assetUrl(path: string, baseOverride?: string): string {
  if (!path) return path;
  if (/^(data:|blob:|https?:\/\/)/i.test(path)) {
    return path;
  }
  const rawBase = baseOverride ?? import.meta.env.BASE_URL ?? '/';
  const normalizedBase = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;

  if (normalizedBase !== '/' && path.startsWith(normalizedBase)) {
    return path;
  }

  const cleanPath = path.replace(/^\/+/, '');
  return `${normalizedBase}${cleanPath}`;
}

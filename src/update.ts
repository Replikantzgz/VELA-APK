import Constants from 'expo-constants';

export type UpdateInfo = { version: string; notes?: string; url?: string; mandatory?: boolean };

export const APP_VERSION: string = Constants.expoConfig?.version ?? '1.0.0';

// Origen de actualizaciones. Acepta:
//  - "owner/repo"            → última release de GitHub (usa el tag como versión y la descripción como notas)
//  - una URL a un JSON       → {"version":"1.2.0","notes":"...","url":"https://...","mandatory":false}
export const DEFAULT_UPDATE_SOURCE = '';

const norm = (v: string) => v.replace(/^v/i, '').split('.').map(n => parseInt(n, 10) || 0);
export function isNewer(remote: string, local: string) {
  const a = norm(remote), b = norm(local);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const x = a[i] ?? 0, y = b[i] ?? 0;
    if (x !== y) return x > y;
  }
  return false;
}

export async function checkForUpdate(source: string): Promise<{ info: UpdateInfo | null; error?: string }> {
  source = (source || '').trim();
  if (!source) return { info: null, error: 'Sin origen de actualizaciones configurado (Ajustes).' };
  try {
    let info: UpdateInfo;
    if (/^[\w.-]+\/[\w.-]+$/.test(source)) {
      const r = await fetch(`https://api.github.com/repos/${source}/releases/latest`, { headers: { Accept: 'application/vnd.github+json' } });
      if (!r.ok) throw new Error(`GitHub respondió ${r.status}`);
      const j = await r.json();
      info = { version: String(j.tag_name || ''), notes: j.body || '', url: j.html_url };
    } else {
      const r = await fetch(source + (source.includes('?') ? '&' : '?') + 't=' + Date.now());
      if (!r.ok) throw new Error(`El servidor respondió ${r.status}`);
      info = await r.json();
    }
    if (!info.version) throw new Error('Respuesta sin versión');
    return { info: isNewer(info.version, APP_VERSION) ? info : null };
  } catch (e: any) {
    return { info: null, error: e.message || 'No se pudo comprobar' };
  }
}

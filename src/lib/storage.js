const KEY = 'asistencia-jugadores-v1';

export function loadState() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : { jornada: null, registros: {} };
  } catch {
    return { jornada: null, registros: {} };
  }
}

export function saveState(state) {
  localStorage.setItem(KEY, JSON.stringify(state));
}

export function uid() {
  return (globalThis.crypto?.randomUUID?.() || `id-${Date.now()}-${Math.random().toString(16).slice(2)}`);
}

export function partidoKey(p) {
  const v = p.versus || p;
  return `${v.idEquipo}-${v.idEquipoVisitante}-${v.hora || ''}`;
}

export function downloadJson(filename, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export async function exportJson(filename, data) {
  const text = JSON.stringify(data, null, 2);
  try {
    const [{ Filesystem, Directory, Encoding }, { Share }] = await Promise.all([
      import('@capacitor/filesystem'),
      import('@capacitor/share'),
    ]);
    const result = await Filesystem.writeFile({
      path: filename,
      data: text,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
    });
    await Share.share({ title: filename, text: filename, url: result.uri, dialogTitle: 'Exportar asistencia' });
    return { ok: true, via: 'share' };
  } catch (e) {
    try {
      downloadJson(filename, data);
      return { ok: true, via: 'download' };
    } catch {
      return { ok: false, error: String(e) };
    }
  }
}

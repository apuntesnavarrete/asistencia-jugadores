import { loadState, saveState, uid, partidoKey, exportJson } from '../lib/storage.js';
import { normalizeJornada, makePlayer } from '../lib/jornada.js';

const state = loadState();
state.ui = state.ui || { view: 'home', selected: null, msg: '', err: '' };

function set(partial) { Object.assign(state.ui, partial); render(); }
function persist() { saveState({ jornada: state.jornada, registros: state.registros }); }

function getRegistros(key) {
  if (!state.registros[key]) state.registros[key] = [];
  return state.registros[key];
}

function escapeHtml(s = '') {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function jornadaHeader(j) {
  return `<div class="card"><h1>Asistencia Jugadores</h1>
    <p><strong>${escapeHtml(j.liga)}</strong> · ${escapeHtml(j.categoria)}</p>
    <p class="muted">${escapeHtml(j.torneo)} · Día: ${escapeHtml(j.dia)}</p></div>`;
}

function renderHome(root) {
  const j = state.jornada;
  root.innerHTML = `
    <div class="card">
      <h1>Asistencia Jugadores</h1>
      <p class="muted">Carga o pega el JSON de jornada para mostrar los partidos del día.</p>
      <div class="row" style="margin:10px 0">
        <label class="file btn">Cargar archivo JSON<input id="file" type="file" accept="application/json,.json" style="display:none"></label>
        <button id="loadSample" class="btn">Pegar ejemplo</button>
        ${j ? '<button id="clear" class="btn">Borrar jornada</button>' : ''}
      </div>
      <label for="jsonInput">JSON de jornada</label>
      <textarea id="jsonInput" placeholder='{"dia":"...","partidos":[...]}'></textarea>
      <div class="row" style="margin-top:10px">
        <button id="import" class="primary">Cargar JSON</button>
      </div>
      ${state.ui.err ? `<p class="danger" style="margin-top:10px">${escapeHtml(state.ui.err)}</p>` : ''}
      ${state.ui.msg ? `<p class="success" style="margin-top:10px">${escapeHtml(state.ui.msg)}</p>` : ''}
    </div>
    ${j ? jornadaHeader(j) + renderMatches(j) : ''}`;

  root.querySelector('#file').addEventListener('change', async (e) => {
    const f = e.target.files?.[0]; if (!f) return;
    root.querySelector('#jsonInput').value = await f.text();
  });
  root.querySelector('#loadSample').onclick = () => {
    root.querySelector('#jsonInput').value = JSON.stringify({
      dia: '2026-11-28', idLiga: 2, liga: 'Liga de las Estrellas ED', idCategoria: 10, categoria: 'Libre_Sabatina', idTorneo: 69, torneo: 'ED-LIBRE_SABATINA-27A',
      partidos: [
        { versus: { equipo: 'Arsenal_Ed1', idEquipo: 96, equipoVisitante: 'Inter_miami', idEquipoVisitante: 914, hora: '9:10 AM', campo: null } },
        { versus: { equipo: 'Real_Madrid_Spq', idEquipo: 303, equipoVisitante: 'Classic', idEquipoVisitante: 888, hora: '9:50 AM', campo: null } }
      ]
    }, null, 2);
  };
  root.querySelector('#clear')?.addEventListener('click', () => {
    state.jornada = null; state.registros = {}; persist(); set({ msg: 'Jornada borrada', err: '' });
  });
  root.querySelector('#import').onclick = () => {
    try {
      const j = normalizeJornada(root.querySelector('#jsonInput').value);
      state.jornada = j; persist(); set({ err: '', msg: 'Jornada cargada correctamente' });
    } catch (e) { set({ err: e.message || String(e), msg: '' }); }
  };
  root.querySelector('#exportJornada')?.addEventListener('click', async () => {
    const payload = buildJornadaExport();
    const name = `asistencia-jornada-${j.dia}-${j.idTorneo}.json`;
    const res = await exportJson(name, payload);
    set({ msg: res.ok ? `Jornada exportada (${res.via})` : 'No se pudo exportar jornada', err: res.ok ? '' : (res.error || '') });
  });
  root.querySelectorAll('[data-open]').forEach(btn => btn.addEventListener('click', () => set({ view: 'match', selected: btn.dataset.open, err: '', msg: '' })));
}

function renderMatches(j) {
  return `<div class="card"><div class="row between"><h2>Partidos del día</h2>
      <div class="row"><span class="muted">${j.partidos.length} partido(s)</span><button id="exportJornada">Exportar jornada JSON</button></div></div>
    ${j.partidos.map((p) => {
      const v = p.versus; const key = partidoKey(p); const count = (state.registros[key] || []).filter(r => r.asistio).length;
      return `<div class="match"><div class="teams">${escapeHtml(v.equipo)} vs ${escapeHtml(v.equipoVisitante)}</div>
        <div class="meta">${escapeHtml(v.hora || '')}${v.campo ? ` · Campo: ${escapeHtml(v.campo)}` : ''} · Asistencias: ${count}</div>
        <button class="primary" data-open="${escapeHtml(key)}">Registrar asistencia</button></div>`;
    }).join('')}</div>`;
}

function findPartido(key) {
  return (state.jornada?.partidos || []).find(p => partidoKey(p) === key);
}

function teamSection(j, p, v, side) {
  const isHome = side === 'home';
  const equipo = isHome ? v.equipo : v.equipoVisitante;
  const idEquipo = isHome ? v.idEquipo : v.idEquipoVisitante;
  const key = partidoKey(p);
  const regs = getRegistros(key).filter(r => String(r.idEquipo) === String(idEquipo));
  return `<div class="card">
    <div class="row between"><h2>${escapeHtml(equipo)}</h2><span class="pill">ID ${escapeHtml(idEquipo)}</span></div>
    <div class="notice">Carga de plantilla por API: deshabilitada / pendiente.</div>
    <div class="row" style="margin-top:10px">
      <div class="field"><label>Nombre</label><input id="name-${side}" placeholder="Nombre jugador"></div>
      <div class="field" style="max-width:140px"><label>Dorsal</label><input id="dorsal-${side}" type="number" min="0" placeholder="0"></div>
      <div style="align-self:end"><button class="primary" data-add="${side}">Agregar jugador</button></div>
    </div>
    <div style="margin-top:10px">
      ${regs.length ? regs.map(r => playerCard(r, key)).join('') : '<p class="muted">Sin jugadores registrados manualmente.</p>'}
    </div>
  </div>`;
}

function playerCard(r, key) {
  return `<div class="player" data-player="${escapeHtml(r.localId)}">
    <div class="player-head">
      <div><strong>#${escapeHtml(r.dorsal ?? '')} ${escapeHtml(r.nombre)}</strong>
        <div class="muted">idJugador: ${escapeHtml(r.idJugador)} ${r.esNuevo ? '· nuevo' : ''}</div></div>
      <label class="row" style="gap:6px"><input type="checkbox" data-action="asistio" data-key="${escapeHtml(key)}" data-id="${escapeHtml(r.localId)}" ${r.asistio ? 'checked' : ''}> Asistió</label>
    </div>
    <div class="stats">
      <div class="field"><label>Goles</label><input type="number" min="0" data-action="goles" data-key="${escapeHtml(key)}" data-id="${escapeHtml(r.localId)}" value="${escapeHtml(r.goles ?? 0)}"></div>
      <div class="field"><label>Expulsión</label>
        <select data-action="expulsion" data-key="${escapeHtml(key)}" data-id="${escapeHtml(r.localId)}">
          ${['', 'Amarilla', 'Roja', 'Doble amarilla'].map(opt => `<option value="${opt}" ${r.expulsion===opt?'selected':''}>${opt || 'Ninguna'}</option>`).join('')}
        </select></div>
      <div class="field"><label>Comentarios</label><input type="text" data-action="comentarios" data-key="${escapeHtml(key)}" data-id="${escapeHtml(r.localId)}" value="${escapeHtml(r.comentarios || '')}" placeholder="Observaciones"></div>
    </div>
    <div class="row" style="margin-top:8px"><button data-action="remove" data-key="${escapeHtml(key)}" data-id="${escapeHtml(r.localId)}">Quitar</button></div>
  </div>`;
}

function renderMatch(root) {
  const j = state.jornada;
  const p = findPartido(state.ui.selected);
  if (!j || !p) { set({ view: 'home', err: 'Partido no encontrado' }); return; }
  const v = p.versus; const key = partidoKey(p);
  root.innerHTML = `
    <div class="topbar"><button class="back" id="back">← Volver</button><div class="muted">${escapeHtml(j.liga)} / ${escapeHtml(j.torneo)}</div></div>
    <div class="card">
      <h1>${escapeHtml(v.equipo)} vs ${escapeHtml(v.equipoVisitante)}</h1>
      <p class="muted">${escapeHtml(j.dia)} · ${escapeHtml(v.hora || '')}${v.campo ? ` · Campo: ${escapeHtml(v.campo)}` : ''}</p>
      <div class="row" style="margin-top:10px">
        <button id="export" class="primary">Exportar JSON</button>
        <span class="muted">Guarda asistencia y stats por jugador.</span>
      </div>
      ${state.ui.err ? `<p class="danger" style="margin-top:10px">${escapeHtml(state.ui.err)}</p>` : ''}
      ${state.ui.msg ? `<p class="success" style="margin-top:10px">${escapeHtml(state.ui.msg)}</p>` : ''}
    </div>
    <div class="grid2">${teamSection(j,p,v,'home')}${teamSection(j,p,v,'away')}</div>`;

  root.querySelector('#back').onclick = () => set({ view: 'home', selected: null, msg: '', err: '' });
  root.querySelectorAll('[data-add]').forEach(btn => btn.addEventListener('click', () => {
    const side = btn.dataset.add; const isHome = side === 'home';
    const equipo = isHome ? v.equipo : v.equipoVisitante;
    const idEquipo = isHome ? v.idEquipo : v.idEquipoVisitante;
    const nombre = root.querySelector(`#name-${side}`).value.trim();
    const dorsal = root.querySelector(`#dorsal-${side}`).value;
    if (!nombre) { set({ err: 'Nombre requerido', msg: '' }); return; }
    const rec = makePlayer({ nombre, dorsal, equipo, idEquipo, jornada: j, asistio: true });
    rec.localId = uid();
    getRegistros(key).push(rec); persist();
    set({ err: '', msg: `Jugador agregado a ${equipo}` });
  }));

  root.querySelectorAll('[data-action]').forEach(el => {
    const handler = () => {
      const { action, key: k, id } = el.dataset;
      const list = getRegistros(k);
      const rec = list.find(r => r.localId === id);
      if (!rec) return;
      if (action === 'remove') {
        state.registros[k] = list.filter(r => r.localId !== id); persist(); set({ msg: 'Jugador eliminado', err: '' }); return;
      }
      if (action === 'asistio') rec.asistio = el.checked;
      if (action === 'goles') rec.goles = Math.max(0, Number(el.value || 0));
      if (action === 'expulsion') rec.expulsion = el.value;
      if (action === 'comentarios') rec.comentarios = el.value;
      persist();
    };
    el.addEventListener(el.type === 'checkbox' || el.tagName === 'SELECT' ? 'change' : 'input', handler);
  });

  root.querySelector('#export').onclick = async () => {
    const payload = buildExport(key, p);
    const name = `asistencia-${j.dia}-${v.idEquipo}-vs-${v.idEquipoVisitante}.json`;
    const res = await exportJson(name, payload);
    set({ msg: res.ok ? `Exportado (${res.via})` : 'No se pudo exportar', err: res.ok ? '' : (res.error || '') });
  };
}

function buildExport(key, p) {
  const j = state.jornada; const v = p.versus;
  const registros = getRegistros(key).map(({ localId, ...r }) => r);
  return {
    jornada: { dia: j.dia, idLiga: j.idLiga, liga: j.liga, idCategoria: j.idCategoria, categoria: j.categoria, idTorneo: j.idTorneo, torneo: j.torneo },
    partido: { equipo: v.equipo, idEquipo: v.idEquipo, equipoVisitante: v.equipoVisitante, idEquipoVisitante: v.idEquipoVisitante, hora: v.hora, campo: v.campo ?? null },
    asistencias: registros,
    updatedAt: new Date().toISOString(),
  };
}

function buildJornadaExport() {
  const j = state.jornada;
  return {
    jornada: { dia: j.dia, idLiga: j.idLiga, liga: j.liga, idCategoria: j.idCategoria, categoria: j.categoria, idTorneo: j.idTorneo, torneo: j.torneo },
    partidos: j.partidos.map((p) => {
      const v = p.versus; const key = partidoKey(p);
      return {
        partido: { equipo: v.equipo, idEquipo: v.idEquipo, equipoVisitante: v.equipoVisitante, idEquipoVisitante: v.idEquipoVisitante, hora: v.hora, campo: v.campo ?? null },
        asistencias: (state.registros[key] || []).map(({ localId, ...r }) => r),
      };
    }),
    updatedAt: new Date().toISOString(),
  };
}

export function render() {
  const root = document.getElementById('app');
  if (!state.jornada) state.ui.view = 'home';
  if (state.ui.view === 'match') renderMatch(root); else renderHome(root);
}

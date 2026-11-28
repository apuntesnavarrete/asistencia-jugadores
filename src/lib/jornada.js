export function normalizeJornada(input) {
  const obj = typeof input === 'string' ? JSON.parse(input) : input;
  if (!obj || typeof obj !== 'object') throw new Error('JSON inválido');
  const required = ['dia', 'idLiga', 'liga', 'idCategoria', 'categoria', 'idTorneo', 'torneo', 'partidos'];
  for (const k of required) if (!(k in obj)) throw new Error(`Falta campo: ${k}`);
  if (!Array.isArray(obj.partidos)) throw new Error('partidos debe ser un arreglo');
  const partidos = obj.partidos.map((p, i) => {
    const v = p?.versus;
    if (!v) throw new Error(`partidos[${i}] sin versus`);
    for (const k of ['equipo', 'idEquipo', 'equipoVisitante', 'idEquipoVisitante', 'hora']) {
      if (!(k in v)) throw new Error(`partidos[${i}].versus falta ${k}`);
    }
    return { versus: { ...v, campo: v.campo ?? null } };
  });
  return {
    dia: String(obj.dia),
    idLiga: obj.idLiga,
    liga: String(obj.liga),
    idCategoria: obj.idCategoria,
    categoria: String(obj.categoria),
    idTorneo: obj.idTorneo,
    torneo: String(obj.torneo),
    partidos,
  };
}

export function makePlayer({ nombre, dorsal, equipo, idEquipo, jornada, asistio = true }) {
  return {
    localId: '',
    idJugador: 999999,
    esNuevo: true,
    nombre: String(nombre || '').trim(),
    dorsal: dorsal === '' || dorsal == null ? '' : Number(dorsal),
    asistio: !!asistio,
    equipo: String(equipo),
    idEquipo,
    torneo: String(jornada.torneo),
    idTorneo: jornada.idTorneo,
    liga: String(jornada.liga),
    idLiga: jornada.idLiga,
    goles: 0,
    expulsion: '',
    comentarios: '',
  };
}

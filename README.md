# Asistencia Jugadores (Capacitor + Vanilla JS)

App web empaquetable como app Android con Capacitor. Permite cargar/pegar un JSON de jornada, ver partidos del día, registrar asistencia por jugador y capturar estadísticas, con guardado local y exportación JSON.

## Funciones
- Cargar/pegar JSON de jornada (valida estructura mínima).
- Mostrar liga, categoría, torneo, día y partidos.
- Registro de asistencia por partido con dos secciones (local/visitante).
- Alta manual de jugador: `nombre`, `dorsal`; jugadores nuevos se guardan con `idJugador: 999999`.
- Estadísticas por jugador: `goles`, `expulsion`, `comentarios`.
- Persistencia en `localStorage`.
- Exportación JSON: Share/Filesystem en Capacitor, descarga en navegador.

## Plantilla por API
La carga de plantilla por `idTorneo`/`idEquipo` está **deshabilitada/pendiente** en la UI (sin consumo aún).

## Formato de entrada (ejemplo)
Ver `sample-jornada.json`.

## Desarrollo web
Requiere Node.js/npm.

```bash
npm install
npm run dev
```

## Build Android (Capacitor)
Requiere Node.js/npm, JDK y Android SDK/Android Studio.

```bash
npm install
npm run build
npx cap add android   # solo la primera vez
npx cap sync android
npx cap open android
```

Desde Android Studio se genera APK/AAB.

## Estructura exportada
```json
{
  "jornada": { "dia": "...", "idLiga": 2, "liga": "...", "idCategoria": 10, "categoria": "...", "idTorneo": 69, "torneo": "..." },
  "partido": { "equipo": "...", "idEquipo": 96, "equipoVisitante": "...", "idEquipoVisitante": 914, "hora": "9:10 AM", "campo": null },
  "asistencias": [
    {
      "idJugador": 999999,
      "esNuevo": true,
      "nombre": "Juan",
      "dorsal": 10,
      "asistio": true,
      "equipo": "Arsenal_Ed1",
      "idEquipo": 96,
      "torneo": "ED-LIBRE_SABATINA-27A",
      "idTorneo": 69,
      "liga": "Liga de las Estrellas ED",
      "idLiga": 2,
      "goles": 1,
      "expulsion": "",
      "comentarios": ""
    }
  ],
  "updatedAt": "2026-..."
}
```

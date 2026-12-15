# Checklist de prueba física — Faro Turbo League (antes del jueves 18 dic)

Haz esta prueba completa una vez en el salón (o en casa con ambas teles y los 4 controles) **el miércoles 17** para descartar cualquier falla el día del evento.

1. **Descarga offline y abre las 2 pantallas:** Abre `https://englishcode-gallery.vercel.app/` en Chrome, descarga **Faro Turbo League** para uso offline y apaga el Wi-Fi para comprobar que abre sin internet. Conecta **TV 1 (HDMI)** y **TV 2 (USB-C → HDMI)** en modo escritorio extendido, abre TV 1 en la tele alta y haz clic en **Open Mission Control ↗** para mover TV 2 a la segunda tele.
2. **Activa pantalla completa en ambas teles (`F`):** Pulsa **Full screen** (o la tecla `F`) en TV 1 y en TV 2. Verifica desde 4 m en el salón oscuro que las frases en inglés y los botones `Q/W/E · A/S/D · J/K/L · I/O/P` se lean sin esfuerzo y sin recorte.
3. **Conecta los 4 controles (Xbox / Switch) y verifica el orden P1–P4:** En el Lobby comprueba que los 4 cuadros muestren el nombre del control (no `KEYS`). Prueba mover izquierda/derecha y votar con **A** en cada control; etiqueta cada control con cinta de color (Rojo, Azul, Verde, Dorado) para que no se revuelvan al rotar pilotos.
4. **Prueba desconexión y reconexión a media carrera:** Inicia una ronda de 2 min en **Faro Grand Prix**, desconecta un control (cable o Bluetooth) durante 3 segundos —verifica que salga el aviso amarillo en ese cuadrante mientras los otros 3 siguen corriendo— y reconéctalo para confirmar que recupera su mismo lugar.
5. **Prueba el ciclo completo Pilotos + Ingenieros + Pit Stop:** Responde 3 retos en TV 2 leyendo la frase completa en inglés en voz alta, manda los poderes a TV 1 y activa con **X/RB** para ver **Team Turbo**. Pulsa `P` para disparar el **Pit Stop**, completa las 4 llantas y verifica que el equipo salga con turbo y que el juego corra fluido a 1080p nativo sin activar `⚡ Fast`.
6. **Prueba recarga sin perder marcador y audio:** A media partida de **Courtyard Soccer** (tras anotar 1 gol), recarga TV 1 (`Ctrl+R`) y confirma que recupera el marcador, el reloj y el enlace con TV 2. Ajusta el volumen de bocinas para que se escuchen los efectos sin tapar la voz de los ingenieros leyendo en inglés.

## Rendimiento verificado (1920×1080 · 4-split · Intel Iris 5100)

Medición limpia con Chrome GPU real (`Mesa Intel(R) Iris(R) Graphics 5100 (HSW GT3)`) tras 12 s de partida activa (ventana de auto-calidad superada):

| Modo | Antes (FPS / ms) | Antes (draws / tris) | Después (FPS / ms) | Después (draws / tris) | `⚡ Fast` |
| --- | --- | --- | --- | --- | --- |
| **Faro Grand Prix (`race`)** | 20.0 FPS · 50.0 ms | 657 · 529,642 | **46.1 FPS** · 21.7 ms | **254** · 151,565 | No (`1920×1080`) |
| **Courtyard Soccer (`soccer`)** | 30.5 FPS · 32.8 ms | 536 · 484,145 | **51.1 FPS** · 19.6 ms | **188** · 137,627 | No (`1920×1080`) |
| **King of the Crown (`crown`)** | 30.6 FPS · 32.7 ms | 454 · 446,379 | **49.0 FPS** · 20.4 ms | **183** · 142,846 | No (`1920×1080`) |

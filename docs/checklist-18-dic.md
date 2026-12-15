# Checklist — Faro Turbo League (jueves 18 dic)

## Arranque en el salón (1 minuto)

Antes de que entre el grupo, con la laptop conectada a la corriente:

1. **Cierra todo lo demás** (T3, terminales, Brave, otras pestañas). El juego comparte el procesador con cualquier otra cosa abierta y pierde FPS.
2. **Conecta las teles y los 4 controles.** En pantallas elige **Extender**. Los controles ya deben llevar su cinta de color: rojo, azul, verde y dorado.
3. **Abre Chrome** en `https://englishcode-gallery.vercel.app/faro-turbo-league/` (o la copia offline). Elige **grado, grupo y 5 min**.
4. **Pulsa Open Mission Control ↗**, arrastra esa ventana a la segunda tele y pulsa **F** en cada ventana. Comprueba que arriba diga **MISSION CONTROL CONNECTED**.
5. **Mueve cada control.** Su cuadro P1–P4 debe mostrar el nombre del control (no `KEYS`). Haz clic en **Mission Control** para que los equipos escriban ahí con el teclado.
6. Los pilotos votan con **A** y tú pulsas **START GAME**. Entre rondas, **Choose Next Game**.

## Plan B

| Si falla… | Haz esto |
| --- | --- |
| **Una tele o el proyector** | Juega con una sola tele: TV 1 en la tele y Mission Control en la pantalla de la laptop, girada hacia los equipos. |
| **Las dos teles** | La pantalla de la laptop muestra TV 1. Los ingenieros dicen la respuesta en voz alta y tú das clic en la opción desde Mission Control en otra ventana (Alt+Tab). |
| **Un control** (se desconecta) | El cuadro muestra **CONTROLLER LOST**. Reconéctalo y pulsa un botón: recupera su lugar. Si no vuelve, pulsa **Switch P_ to Bot** y ese alumno pasa a su equipo de ingenieros. |
| **Faltan controles** | P1 juega con **WASD + E**, P2 con **flechas + Shift derecho**. La ventana del juego debe tener el foco. |
| **El juego se ve lento** | Pulsa **⚡** en la barra de arriba (mueve el mouse para verla). Cierra cualquier otra app. |
| **Se congela o recargas por error** | `Ctrl+R` en esa ventana: recupera marcador, reloj y enlace con la otra tele. |
| **No hay internet** | Usa la copia descargada en la galería (paso 1 de la prueba física). |

---

## Prueba física (miércoles 17)

Haz esta prueba completa una vez en el salón (o en casa con ambas teles y los 4 controles) **el miércoles 17** para descartar cualquier falla el día del evento.

1. **Descarga offline y abre las 2 pantallas:** Abre `https://englishcode-gallery.vercel.app/` en Chrome, descarga **Faro Turbo League** para uso offline y apaga el Wi-Fi para comprobar que abre sin internet. Conecta **TV 1 (HDMI)** y **TV 2 (USB-C → HDMI)** en modo escritorio extendido, abre TV 1 en la tele alta y haz clic en **Open Mission Control ↗** para mover TV 2 a la segunda tele.
2. **Activa pantalla completa en ambas teles (`F`):** Pulsa **Full screen** (o la tecla `F`) en TV 1 y en TV 2. Verifica desde 4 m en el salón oscuro que las frases en inglés y los botones `Q/W/E · A/S/D · J/K/L · I/O/P` se lean sin esfuerzo y sin recorte.
3. **Conecta los 4 controles (Xbox / Switch) y verifica el orden P1–P4:** En el Lobby comprueba que los 4 cuadros muestren el nombre del control (no `KEYS`). Prueba mover izquierda/derecha y votar con **A** en cada control; etiqueta cada control con cinta de color (Rojo, Azul, Verde, Dorado) para que no se revuelvan al rotar pilotos.
4. **Prueba desconexión y reconexión a media carrera:** Inicia una ronda de 2 min en **Faro Grand Prix**, desconecta un control (cable o Bluetooth) durante 3 segundos —verifica que salga el aviso amarillo en ese cuadrante mientras los otros 3 siguen corriendo— y reconéctalo para confirmar que recupera su mismo lugar.
5. **Prueba el ciclo completo Pilotos + Ingenieros + Pit Stop:** Responde 3 retos en TV 2 leyendo la frase completa en inglés en voz alta, manda los poderes a TV 1 y activa con **X/RB** para ver **Team Turbo**. Pulsa `P` para disparar el **Pit Stop**, completa las 4 llantas y verifica que el equipo salga con turbo y que el juego corra fluido a 1080p nativo sin activar `⚡ Fast`.
6. **Prueba recarga sin perder marcador y audio:** A media partida de **Courtyard Soccer** (tras anotar 1 gol), recarga TV 1 (`Ctrl+R`) y confirma que recupera el marcador, el reloj y el enlace con TV 2. Ajusta el volumen de bocinas para que se escuchen los efectos sin tapar la voz de los ingenieros leyendo en inglés.

## Rendimiento medido el 15 dic (1920×1080 · 4 vistas · Intel Iris 5100)

La laptop tenía otros procesos pesados abiertos (carga 5–8), así que medimos también el tiempo de CPU que gasta cada cuadro. Ese tiempo casi no cambia con la carga y permite estimar los FPS con la laptop libre. El cuello de botella es el proceso de GPU de Chrome, que traduce las órdenes de dibujo: unos 19–20 ms por cuadro.

| Modo | FPS reales con la laptop ocupada | CPU por cuadro: página / proceso GPU | FPS estimados con la laptop libre |
| --- | --- | --- | --- |
| Faro Grand Prix | 39.7 | 10.9 ms / 20.3 ms | ≈ 49 |
| Courtyard Soccer | 40.8 | 10.2 ms / 19.6 ms | ≈ 51 |
| King of the Crown | 42.1 | 9.8 ms / 18.8 ms | ≈ 53 |

Con otras apps compitiendo por el procesador, el juego bajó hasta 20–30 FPS en algunas mediciones. Por eso el paso 1 del arranque es cerrar todo lo demás.

### Medición anterior (14 dic, optimización de draw calls)

Medición limpia con Chrome GPU real (`Mesa Intel(R) Iris(R) Graphics 5100 (HSW GT3)`) tras 12 s de partida activa (ventana de auto-calidad superada):

| Modo | Antes (FPS / ms) | Antes (draws / tris) | Después (FPS / ms) | Después (draws / tris) | `⚡ Fast` |
| --- | --- | --- | --- | --- | --- |
| **Faro Grand Prix (`race`)** | 20.0 FPS · 50.0 ms | 657 · 529,642 | **46.1 FPS** · 21.7 ms | **254** · 151,565 | No (`1920×1080`) |
| **Courtyard Soccer (`soccer`)** | 30.5 FPS · 32.8 ms | 536 · 484,145 | **51.1 FPS** · 19.6 ms | **188** · 137,627 | No (`1920×1080`) |
| **King of the Crown (`crown`)** | 30.6 FPS · 32.7 ms | 454 · 446,379 | **49.0 FPS** · 20.4 ms | **183** · 142,846 | No (`1920×1080`) |

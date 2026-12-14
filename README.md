# ASTRO ARCADE MULTIVERSO

Colección de juegos arcade retro espaciales en HTML5 Canvas + JavaScript puro (sin dependencias externas ni paso de compilación; sprites pixel-art y audio chiptune generados por código).

## Versiones incluidas

Abre `index.html` y pulsa el ojo de una portada para ver su animación. Pulsa **Jugar** para entrar en esa versión.

1. **Versión 1 — ASTRO PIXEL STORM** (`astro_pixel_storm.html`)
   - Formato panorámico 960×600, Interceptor clásico, Bomba Nova, sistema de combos y Estación Jefe Kronos.
2. **Versión 2 — ASTRO VANGUARDIA** (`variante_juego_01/ai_studio_code.html`)
   - Cabina arcade vertical 3:4, barra de escudo HP, planetas pixel-art AI/ML & GEN AI con dithering Bayer y Estación Dreadnought.
3. **Versión 3 — ASTRO COSMOS ULTRA** (`variante_juego_02/index.html`)
   - Combina los assets de V1 y V2 con 4 naves seleccionables en hangar, 10 tipos de enemigos, 3 megajefes rotativos (incluido el Titán Robótico Cósmico Hyperion), Hiper-Carga, drones escolta, galería de assets y fondos cósmicos en 5 capas con soles, nebulosas, planetas, estaciones espaciales y robots cósmicos.
4. **Versión 4 — NEBULA CITADEL ZERO** (`variante_juego_03/index.html`)
   - Edición táctica progresiva con 3 naves nuevas con habilidad propia (`[E]` Pulso PEM, Escudo Aegis o Salto de Fase), 7 enemigos inéditos desbloqueados gradualmente oleada a oleada, 3 nuevos megajefes de 2 fases (*Solaris-IX*, *Kraken-0* y *Omega-Prime*), fondos con agujero negro, astilleros y guardianes de jade, y power-ups más limitados pero variados y decisivos (incluyendo salvas de misiles teledirigidos).

## Cómo ejecutar

- **Online (GitHub Pages):** https://ogaldos.github.io/retro_arcade/
- **Directamente en el navegador:** haz doble clic en `index.html`.
- **Con servidor local:**
  ```bash
  python3 -m http.server 3000 --bind 127.0.0.1
  ```
  y abre `http://127.0.0.1:3000/`.

## Controles

En el selector usa las flechas y **Enter** para abrir el juego elegido, o pulsa **1** a **4** para ir directamente a una versión. **Esc** cierra las vistas previas y los diálogos.

| Acción | Control |
| --- | --- |
| Pilotar | Flechas, WASD, ratón o arrastre táctil |
| Despegar y disparar | Espacio |
| Activar o desactivar el disparo automático | F |
| Pausar o continuar | P o Esc |
| Silenciar o activar el sonido | M |
| Bomba Nova (V1, V3 y V4) | X o Mayús |
| Hiper-Carga (V3) o habilidad táctica (V4) | E |

Las partidas se pausan al cambiar de pestaña. En móviles en vertical, los juegos panorámicos ofrecen una superficie táctil bajo la zona de juego para mover la nave sin ocultarla.

Los récords de las partidas terminadas y la preferencia de sonido se guardan en el navegador. Usa el servidor local para compartirlos entre páginas del mismo origen. Con almacenamiento bloqueado puedes seguir jugando, pero los cambios se pierden al salir de la página.

## Recursos locales

Las ilustraciones del selector están en `assets/`. Las fuentes Jersey 10, Space Grotesk, Press Start 2P y VT323 se distribuyen en `assets/fonts/` junto con sus licencias SIL Open Font License 1.1. El sitio funciona sin descargar fuentes externas.

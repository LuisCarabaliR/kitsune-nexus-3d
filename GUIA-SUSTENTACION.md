# Guía de sustentación — Kitsune Nexus 3D

## Enlaces de entrega
- Aplicación: https://luiscarabalir.github.io/kitsune-nexus-3d/
- Código actualizado: https://github.com/LuisCarabaliR/kitsune-nexus-3d/tree/main

## Presentación
Kitsune Nexus es una experiencia web 3D de exploración. Lumi recorre una plaza central y puede visitar Ciudad Neón, Santuario del Viento y Hangar Mecha. En cada mundo hay un desafío; al estabilizar los tres núcleos se habilitan carrera, pulso y doble salto. El desafío central reúne estas habilidades. También existen accesos rápidos para activar los núcleos y una alternativa mediante botón para avanzar en la prueba final.

## Recorrido sugerido
1. Mover a Lumi con WASD, saltar con espacio y explicar que la cámara se puede girar arrastrando y alejar con la rueda.
2. Acercarse a un portal o usar el botón de entrada, mostrar su escenario y regresar al Nexus.
3. Activar los núcleos, mostrar las tres habilidades y entrar al desafío central. Completar sus objetivos y mostrar la pantalla final.
4. Acercar la cámara a los portales y señalar el efecto de energía animado en su interior.

## Shaders GLSL
El archivo `src/components/PortalShader.tsx` define un `ShaderMaterial` de Three.js. El vertex shader transforma los vértices con las matrices de modelo, vista y proyección y transmite las coordenadas UV. El fragment shader calcula la distancia y el ángulo respecto al centro para generar espirales y anillos, mezcla los colores de cada mundo y modifica el efecto con `uTime`. React Three Fiber actualiza ese tiempo en cada fotograma mediante `useFrame`. `NexusPortal.tsx` aplica el material al disco interior del portal. Es GLSL, no TSL; no depende de WebGPU.

## Temas que se pueden mostrar
- Escena, cámara y renderizador: `NexusScene.tsx`.
- Geometrías, materiales, iluminación y animación: `NexusPortal.tsx`, `FinalArena.tsx` y `WorldScenery.tsx`.
- Personaje y animaciones: `NexusExplorer.tsx` usa un modelo VRM y clips de animación.
- Interacción y movimiento: controles de teclado, cámara y misiones en los componentes del juego.
- Shaders: `PortalShader.tsx`.

No afirmar que todos los temas del curso están implementados sin compararlos con las diapositivas. Tampoco confundir colisiones o movimiento programado con un motor de física completo. El progreso de núcleos de la partida se reinicia al recargar. Realizar una prueba completa en el equipo de exposición antes de entregar.

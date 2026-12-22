# Hi-Lo — Entrenador de blackjack

Aprende a contar cartas con el sistema Hi-Lo jugando manos completas contra un crupier. Fichas ficticias, sin dinero real y sin cuentas.

**[Probar la demo](https://victorsandonmatrix.github.io/blackjack-hilo/)**

![Portada con el abanico de cartas en 3D](docs/capturas/portada.png)

## Qué hace

- **Aprendizaje:** cada carta muestra su valor (+1, 0, −1), la libreta lleva la cuenta y el botón recomendado se ilumina, con la explicación de por qué.
- **Práctica:** sin ayudas. Cada 3 a 5 manos el crupier te pregunta la cuenta corrida.
- **Repaso:** al terminar cada mano, compara tu apuesta y tus jugadas con la estrategia correcta.
- **Mesa completa:** 6 mazos, dividir hasta 4 manos, doblar tras dividir, seguro y carta de corte.

| Mesa | La cuenta, paso a paso |
| --- | --- |
| ![Mesa en modo Aprendizaje](docs/capturas/mesa.png) | ![Explicación animada de la cuenta corrida](docs/capturas/conteo.png) |

| Jugar | Repaso | Práctica |
| --- | --- | --- |
| ![Mesa en móvil](docs/capturas/movil-mesa.png) | ![Repaso de la mano en móvil](docs/capturas/movil-repaso.png) | ![Pregunta de la cuenta en móvil](docs/capturas/movil-practica.png) |

## Con qué está hecho

| Tecnología | Para qué se usa aquí |
| --- | --- |
| Next.js + React + TypeScript | Dos rutas exportadas como sitio estático |
| React Three Fiber / Three.js | Abanico 3D de la portada: cada carta que volteas mueve la cuenta |
| GSAP | Explicación de la cuenta ligada al scroll y mezcla del zapato |
| Lenis | Scroll fluido en la portada |
| Motion | Reparto y volteo de cartas, fichas, resultado y paneles |
| Tailwind CSS | Tokens de la paleta y estilos de la portada |
| shadcn/ui (sobre Radix) | Diálogo, hoja inferior, menús, botones y selector de modo |
| Vitest | Tests del motor, la estrategia y el estado de la interfaz |

## Cómo está organizado

```
app/            rutas de Next.js: portada y /jugar
src/engine/     reglas del juego: reductor puro, sin dependencias de la interfaz
src/strategy/   estrategia básica, desviaciones por la cuenta y explicaciones
src/ui/         mesa, estado y persistencia
src/landing/    portada
src/components/ componentes shadcn/ui
```

El motor es una función `dispatch(estado, acción) → estado` con el azar inyectable, así que cualquier mano se puede reproducir en un test.

## Accesibilidad

Se juega entero con teclado (`1` pedir, `2` plantarse, `3` doblar, `4` dividir, `P` pista, `L` libreta, `Enter` repartir). Con «reducir movimiento» activado no hay scroll fijado ni animaciones largas. Si WebGL falla, la portada usa cartas en CSS.

## Desarrollo

```bash
npm install
npm run dev
```

`npm test` corre los tests, `npm run lint` el linter y `npm run build` genera el sitio en `out/`.

## Despliegue

`.github/workflows/pages.yml` prueba, compila y publica en GitHub Pages con cada push a `main` o `master`. Antes hay que elegir **GitHub Actions** en Settings → Pages → Source. La ruta del repositorio se configura sola.

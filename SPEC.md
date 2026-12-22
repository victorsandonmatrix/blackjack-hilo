# Hi-Lo — Entrenador de blackjack (especificación del orquestador)

App web educativa (Next.js con exportación estática + React 19 + TypeScript, tests con Vitest) para aprender a contar
cartas con Hi-Lo jugando manos reales contra un crupier. Fichas ficticias, sin dinero real.
Todo el texto de la interfaz en español.

Diseño de referencia (fuente de verdad visual): `design/*.dc.html`
- `Main.dc.html` — Escritorio, modo Aprendizaje (mesa + panel/libreta de conteo, pista "¿Por qué?").
- `Practica.dc.html` — Escritorio, modo Práctica (el crupier pregunta la cuenta corrida, stepper − / +, Responder).
- `Movil-Apuesta.dc.html` — Móvil antes de la mano (apuesta sugerida, fichas 10/25/100/500, Retirar, REPARTIR).
- `Movil-Resultado.dc.html` — Móvil fin de mano (resultado, "Repaso": apuesta bien elegida / corrección de jugada).
- `ComoFunciona.dc.html` — Página explicativa.
Paleta: fondo #0A0F0D, texto #E8EDEA, tapete #0E5638, madera #2B1A10, dorado #D9C08A / #F1DDB0,
gris #8F9C96. Fuentes: Inter (UI), Cinzel (marca/titulares), Space Grotesk (cartas y números).

## Reglas de la mesa
6 mazos · crupier se planta en 17 suave (S17) · Blackjack paga 3:2 · doblar con 2 cartas cualesquiera ·
doblar tras dividir (DAS) · dividir hasta 3 veces (máx. 4 manos) · ases divididos reciben 1 carta y no
re-dividen · seguro (paga 2:1) cuando el crupier muestra As · sin rendición · apuesta 10–500.
Corte (carta naranja) a ~75% del zapato: al llegar, se termina la mano y se baraja; cuenta corrida vuelve a 0.
Fichas iniciales: 1000. Unidad de apuesta = 10.

## Conteo Hi-Lo
2–6 = +1, 7–9 = 0, 10/J/Q/K/A = −1. Cuenta solo cartas boca arriba; la oculta del crupier cuenta al voltearse.
Mazos restantes = cartas en zapato / 52, redondeado al 0.5 más cercano (mínimo 0.5).
Cuenta real = corrida / mazos restantes, truncada hacia cero (usar Math.trunc) para decisiones.
Apuesta sugerida (unidades): real ≤ +1 → 1; +2 → 2; +3 → 4; ≥ +4 → 8.

## Estrategia
Estrategia básica 6 mazos, S17, DAS, sin rendición. Desviaciones "Illustrious 18" (sin rendición) incluidas, p. ej.:
seguro con real ≥ +3; 16 vs 10 plantarse con real ≥ 0; 15 vs 10 plantarse con real ≥ +4;
10,10 vs 5 dividir con ≥ +5, vs 6 con ≥ +4; 10 vs 10 doblar ≥ +4; 12 vs 3 plantarse ≥ +2; 12 vs 2 plantarse ≥ +3;
11 vs A doblar ≥ +1; 9 vs 2 doblar ≥ +1; 10 vs A doblar ≥ +4; 9 vs 7 doblar ≥ +3; 16 vs 9 plantarse ≥ +5;
13 vs 2 pedir ≤ −1; 12 vs 4 pedir ≤ −1; 12 vs 5 pedir ≤ −2; 12 vs 6 pedir ≤ −1; 13 vs 3 pedir ≤ −2.
Cada recomendación trae una explicación corta en español (como en el diseño:
"Con tantas cartas altas por salir, 16 contra 10 se planta.").

## Modos
- **Aprendizaje**: la libreta muestra corrida, real, mazos; pista de jugada (con "¿Por qué?"), apuesta sugerida.
  Atajos: 1 Pedir, 2 Plantarse, 3 Doblar, 4 Dividir, P pista/porqué, L libreta.
- **Práctica**: libreta cerrada por defecto (abrirla cuenta como "ayuda" y se registra). Cada N manos (aleatorio 3–5)
  el crupier pregunta la cuenta corrida antes de repartir; el usuario responde con stepper; se marca acierto.
- **Fin de mano (Repaso)**: resultado, cambio de fichas, evaluación de la apuesta (vs sugerida) y de cada jugada
  (vs estrategia con desviaciones), con explicación.
- Estadísticas de sesión: manos, % jugadas correctas, % apuestas correctas, banca (+/−), aciertos de cuenta.
  Persistir fichas y estadísticas en localStorage (envuelto en try/catch).

## Arquitectura y dueños (agentes)
- `src/engine/types.ts` — contratos compartidos (orquestador; NO modificar sin avisar).
- `src/engine/` (agente **motor**): `cards.ts` (zapato, barajar con RNG inyectable), `hand.ts` (valor, suave, BJ),
  `game.ts` (máquina de estados pura: `createGame`, `dispatch(state, action) → state`), `count.ts` (Hi-Lo).
- `src/strategy/` (agente **estrategia**): `basic.ts`, `deviations.ts`, `advisor.ts` (`recommendAction`,
  `recommendBet`, `recommendInsurance`, `evaluateDecision`), explicaciones en español.
- `app/` (rutas), `src/landing/` (portada) y `src/ui/` + estilos (agente **interfaz**): componentes según el diseño, responsivo
  (escritorio y móvil ≤ 640px), hook `useGame` que envuelve el motor, sección Cómo funciona en la portada.
- Tests: `*.test.ts` junto a cada módulo. `npx vitest run` y `npm run build` deben pasar.

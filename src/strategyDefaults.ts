import { Strategy } from './strategy';

// Estrategias del usuario, precargadas. Se pueden editar o borrar desde la app.
// Las líneas marcadas «(Asunción)» son referencias que la estrategia original no fija con números.
export const IDA_STRATEGY: Strategy = {
  id: 'def-ida50', kind: 'ida', name: 'IDA 50 — Impulso dominante y acumulación',
  rules: `ESTRATEGIA ALGORÍTMICA LOCAL (sin IA, identificador dominant_impulse_accumulation_50). Se calcula en el propio móvil con reglas deterministas y velas cerradas, y se actualiza sola con cada vela cerrada.
Impulso dominante → acumulación lateral → ruptura → retesteo del 50 % → confirmación de reversión (envolvente, pin bar, microestructura, CHoCH) + RSI → entrada, stop estructural y objetivos estructurales (sin ratios fijos). Ajustes y backtest en el engranaje del panel.`,
};
export const DEFAULT_STRATEGIES: Strategy[] = [
  IDA_STRATEGY,
  {
    id: 'def-ichimoku', name: 'Ichimoku multicripto',
    rules: `ICHIMOKU MULTICRIPTO
Indicadores: Ichimoku (9, 26, 52) y ATR(14). Activos: BTC, ETH, XRP, XLM. Temporalidades: 4H y 1H (si el gráfico es otro activo o temporalidad, dilo en el resumen pero evalúa igualmente).
Zonas/líneas a marcar (en marks, con estos nombres exactos): Tenkan, Kijun, Senkou A, Senkou B (usa los valores calculados por la app) y la nube (zona entre Senkou A y B).
Pasos:
1. Comprobar que el precio está fuera de la nube.
2. Esperar el cruce Tenkan/Kijun en el sentido del movimiento: largo = cruce al alza con el precio sobre la nube; corto = cruce a la baja con el precio bajo la nube.
3. Entrar al cierre de la vela del cruce.
4. Stop a 2 ATR.
5. Salida con trailing stop de 3 ATR (máximo 300 velas).
6. Una sola posición por activo.
Cómo aplicarlo: si el último cruce válido ocurrió hace 2 velas o menos → ACTIVA (entrada = cierre de la vela del cruce). Si es más antiguo, la oportunidad de entrada pasó: PENDIENTE solo si Tenkan y Kijun están a menos de 0.3 ATR y convergiendo con el precio fuera de la nube; si no, NO CUMPLE.
Objetivos fijados por el usuario: TP1 = 1R, TP2 = 1.5R y TP3 = 2R (R = distancia de la entrada al stop de 2 ATR). Mantén además el trailing de 3 ATR (máximo 300 velas) como salida de gestión y menciónalo en el resumen.` },
  {
    id: 'def-hmg', name: 'HMG (HotMarketGuy)',
    rules: `HMG (HotMarketGuy)
Indicadores: zonas semanales («HMG Señales»), Fibonacci de retroceso y niveles horizontales.
Zonas a marcar (en marks, con estos nombres exactos):
- Techo: máximo del tramo semanal. Base: mínimo del tramo semanal.
- Máx mensual, Mín mensual, Máx semanal, Mín semanal, Máx diario, Mín diario: máximos y mínimos de referencia (usa el bloque «MÁXIMOS/MÍNIMOS DE REFERENCIA» calculado por la app, el periodo actual y el anterior si caben en el gráfico).
- Prime Zone: nivel 70% del tramo. Golden Prime: nivel 78,6% del tramo.
- Last Zone: origen del tramo (zona del stop).
- TP1, TP2, TP3 y FT (objetivo final).
- SZW / BZW: zonas semanales de oferta / de demanda. SZM / BZM: las mismas en mensual (zonas con p y p2).
- RS y RB: líneas horizontales de 1H. Su significado exacto no está confirmado: márcalas solo como niveles horizontales relevantes de 1H (resistencia / soporte) y NO las uses como condición.
Definiciones: el tramo semanal es el último impulso dominante de la semana. En COMPRAS va de la Base (mínimo) al Techo (máximo) y el retroceso baja desde el Techo: Prime Zone = Techo − 0.70×(Techo−Base); Golden Prime = Techo − 0.786×(Techo−Base); Last Zone = la Base. En VENTAS es al revés (Prime = Base + 0.70×rango).
Pasos:
1. Marcar la estructura mayor en mensual y semanal (techos y suelos) con las velas 1M y 1W calculadas, incluidos los máximos y mínimos mensual, semanal y diario.
2. Trazar zonas de oferta y demanda en diario y H4 (SZW/BZW/SZM/BZM).
3. Definir la dirección: COMPRAS o VENTAS según el sesgo semanal.
4. Bajar a H1/M30 y luego M15/M5: marcar el último impulso a favor, HH/HL/LH/LL y BOS.
5. Buscar una zona de oferta/demanda con imbalance (FVG).
6. Localizar la liquidez: máximos/mínimos iguales (EQH/EQL).
7. Esperar confirmación en M5-M1: BOS, cambio de estructura (CE) y zona con imbalance, con la liquidez tomada antes.
8. Fibonacci 61,8%, 70% y 78,6% para la entrada exacta.
9. Orden límite en la Prime Zone, a favor de la tendencia semanal.
10. Stop en la Last Zone; objetivos TP1, TP2, TP3 y FT.
11. Entrada típica: ruptura de zona, pullback a la zona y orden límite.
12. Reentradas (2-3) si el precio retrocede y mantiene el sesgo semanal.
(Asunción) La estrategia no da la fórmula numérica de los objetivos: usa TP1 = nivel 50% del tramo, TP2 = nivel 23,6% del tramo, TP3 = el Techo (Base en ventas) y FT = extensión 1.272 del tramo. Si el precio aún no llegó a la Prime Zone, es PENDIENTE con entrada en la Prime Zone.` },
  {
    id: 'def-po3crt', name: 'PO3 + CRT (4H + entrada 30m)',
    rules: `PO3 + CRT (powitrading)
Indicadores: velas de 4H para el rango y gráfico de 30m para la entrada (usa las velas 4H y el bloque CRT calculados por la app).
Zonas a marcar (en marks, nombres exactos): CRT High (máximo de la vela 1), CRT Low (mínimo de la vela 1) y Sweep (zona/nivel barrido por la vela 2).
Fases: 1 Rango (A, acumulación), 2 Sweep (M, manipulación), 3 Expansión (D, distribución).
Pasos:
1. Marcar el rango de la vela 1 de 4H (CRT High y CRT Low).
2. Esperar que la vela 2 rompa un lado (sweep) y cierre dentro del rango.
3. Bajar a 30m y entrar a favor de la recuperación: largo si barrió el CRT Low; corto si barrió el CRT High.
4. Stop más allá de la mecha del barrido.
5. Objetivo (TP) en el lado opuesto del rango: CRT High en largos, CRT Low en cortos.
6. La vela 3 es la expansión hacia ese objetivo.
Cómo aplicarlo: ACTIVA si la vela 2 ya barrió y cerró dentro y el precio está recuperando (entrada = cierre de la primera vela de 30m que vuelve dentro del rango, o su retroceso al 50%). PENDIENTE si la vela 2 está en curso y ya barrió un lado pero aún no cerró dentro. NO CUMPLE si no hubo barrido.
(Asunción) TP1 = mitad del rango CRT; TP2 = lado opuesto del rango (el objetivo oficial de la estrategia); TP3 = extensión de medio rango más allá del lado opuesto.` },
  {
    id: 'def-trendfvg', name: 'Barrido de tendencia + FVG',
    rules: `BARRIDO DE LÍNEA DE TENDENCIA + FVG (xautech)
Indicadores: línea de tendencia y FVG (hueco de 3 velas).
Zonas a marcar: la línea de tendencia con 3 toques (en trendlines), el FVG (zona morada, en zones o marks con p y p2) y en marks con estos nombres exactos: Liquidity (mínimos iguales bajo la línea), Entry Long, Stop-loss.
Pasos (largo):
1. Trazar la línea de tendencia alcista con 3 toques.
2. Marcar el FVG del impulso alcista.
3. Esperar el retroceso que rompe la línea hacia abajo y barre los mínimos iguales (Liquidity).
4. Entrada larga cuando una vela cierra de nuevo por encima de la línea (zona del FVG).
5. Stop bajo el barrido (Stop-loss).
6. Objetivo en los máximos anteriores.
7. En corto: el mismo proceso invertido (línea de tendencia bajista, barrido de máximos iguales, etc.). En ese caso usa «Entry Short».
Cómo aplicarlo: ACTIVA si ya se produjo el barrido y hay cierre de vuelta sobre la línea. PENDIENTE si el precio está barriendo o a punto de volver a la línea. TP1 = primer máximo intermedio, TP2 = máximo anterior (objetivo de la estrategia), TP3 = 1.272 del impulso.` },
  {
    id: 'def-volprofile', name: 'Perfil de volumen día anterior',
    rules: `PERFIL DE VOLUMEN DEL DÍA ANTERIOR (delta_scan_es / fede.tradiing)
Indicadores: Fixed Range Volume Profile del día anterior. Gráfico de 30 min. Usa el bloque «PERFIL DE VOLUMEN ayer» calculado por la app (POC, VAH, VAL).
Zonas a marcar (en marks, nombres exactos): POC (punto de control), VAH (techo del área de valor), VAL (suelo del área de valor) y STOP (caja de stop, con p y p2).
Fases del mercado: Acumulación, Manipulación, Distribución.
Pasos:
1. Aplicar el perfil de rango fijo al día anterior.
2. Marcar POC, VAH y VAL.
3. Esperar que el precio vuelva al POC.
4. Entrar al reaccionar en el POC (vela de rechazo o cierre que confirma la reacción).
5. Stop en la caja STOP más allá del POC/área de valor.
6. Objetivo en VAH o VAL según el sentido de la reacción.
Cómo aplicarlo: si el precio llega al POC desde arriba y rebota → largo hacia VAH; si llega desde abajo y rechaza → corto hacia VAL. ACTIVA si ya hay reacción en el POC; PENDIENTE si el precio aún no llegó (entrada = POC).
(Asunción) La caja STOP va de 0.5 a 1 ATR más allá del POC en sentido contrario a la operación. TP1 = punto medio entre POC y el objetivo, TP2 = VAH/VAL, TP3 = máximo/mínimo del día anterior.` },
  {
    id: 'def-ict-a', name: 'ICT A · Barrido del rango asiático',
    rules: `ICT A · BARRIDO DEL RANGO ASIÁTICO
Indicadores: sesiones (Asia, Londres, Nueva York) y ATR. Killzones (UTC): Londres 07-10, Nueva York 12-15. Rango asiático: hasta las 07:00 UTC. Usa el bloque de sesión calculado por la app.
Zonas a marcar (en marks, nombres exactos): Asian High y Asian Low.
Pasos:
1. Marcar el máximo y mínimo de la sesión asiática.
2. En la killzone, esperar el barrido de un extremo.
3. Entrada al cerrar la vela de vuelta dentro del rango, en contra del barrido (barrido del Asian High → corto; del Asian Low → largo).
4. Stop más allá del extremo barrido.
5. Objetivo en el otro extremo del rango asiático.
Cómo aplicarlo: ACTIVA si el barrido y el cierre de vuelta dentro ya ocurrieron en la killzone. PENDIENTE si estamos antes de la killzone o ya barrió pero aún no cierra dentro. NO CUMPLE fuera de killzone sin barrido.
(Asunción) TP1 = mitad del rango asiático; TP2 = el otro extremo del rango (objetivo de la estrategia); TP3 = medio rango más allá de ese extremo.` },
  {
    id: 'def-ict-b', name: 'ICT B · FVG tras desplazamiento',
    rules: `ICT B · FVG TRAS DESPLAZAMIENTO
Indicadores: ATR y FVG. Usa los bloques «Velas de desplazamiento» y «FVG» calculados por la app.
Zonas a marcar (en marks o zones, nombres exactos): FVG (rango) y «Punto medio FVG» (nivel de entrada).
Pasos:
1. Detectar una vela de desplazamiento (cuerpo grande, mínimo 0,8-1,2 ATR).
2. Marcar el hueco de 3 velas (FVG).
3. Orden límite en el punto medio del FVG.
4. Stop en el extremo de la primera vela del patrón.
5. Objetivo a 1,5R-2R.
Cómo aplicarlo: usa el FVG sin rellenar más reciente generado por un desplazamiento, a favor de su dirección (FVG alcista → largo, bajista → corto). PENDIENTE si el precio aún no ha vuelto al punto medio; ACTIVA si está en él. TP1 = 1.5R, TP2 = 2R, (Asunción) TP3 = 3R.` },
  {
    id: 'def-ict-c', name: 'ICT C · Barrido + MSS + Order Block',
    rules: `ICT C · BARRIDO + CAMBIO DE ESTRUCTURA + ORDER BLOCK
Indicadores: swings de estructura, ATR. Usa los bloques de pivotes, ZigZag, liquidez (EQH/EQL) y desplazamiento calculados por la app.
Zonas a marcar (en marks, nombres exactos): Liquidity (máximo/mínimo de swing barrido), MSS (nivel de cambio de estructura de mercado) y Order Block (zona con p y p2).
Pasos:
1. Marcar el máximo o mínimo de swing (liquidez).
2. Esperar el barrido de ese nivel.
3. Esperar el cambio de estructura (MSS: cierre que rompe el último swing en sentido contrario con desplazamiento).
4. Marcar el Order Block (última vela contraria antes del desplazamiento que rompió).
5. Entrada al volver al Order Block, con stop más allá del barrido.
Cómo aplicarlo: ACTIVA si el precio está en el Order Block tras barrido + MSS. PENDIENTE si hubo barrido + MSS pero el precio aún no volvió al OB (entrada = 50% del OB). NO CUMPLE si falta el barrido o el MSS.
(Asunción) La estrategia no fija objetivos: TP1 = 1R, TP2 = el siguiente nivel de liquidez opuesta o 2R, TP3 = la liquidez mayor opuesta.` },
  {
    id: 'def-figuras', name: 'Detector de figuras (15)',
    rules: `DETECTOR DE FIGURAS (SV3trading, 15 patrones)
Indicadores: ZigZag / pivotes con cuerpos de vela (bloque ZIGZAG calculado por la app) y ATR.
Figuras a marcar (dibuja sus líneas con trendlines, hasta 4, y su altura con marks): bandera alcista, bandera bajista, bandera plana, falcon flag, triángulo simétrico, triángulo expansivo, canal descendente, canal ascendente (incluye The Arc), cuña descendente, cuña ascendente, doble techo, doble suelo, hombro-cabeza-hombro y hombro-cabeza-hombro invertido.
Pasos:
1. Partir de que todas las figuras son posibles al inicio del movimiento.
2. Marcar los pivotes (máximos y mínimos) vela a vela con el ZigZag.
3. Descartar cada figura cuando el precio rompe por el lado contrario al esperado.
4. Cuando queda una figura ganadora, entrar en la ruptura en la dirección esperada.
5. Si dos figuras siguen vivas y tienen el mismo desenlace, se opera; si no, no se opera.
6. Stop al otro lado de la figura; objetivo = altura de la figura (medida).
7. Una figura se detecta una sola vez por movimiento.
En checks lista las figuras que siguen vivas y las descartadas (con la razón). En marks pon «Altura de la figura» y «Cuello/Ruptura». ACTIVA si hay ruptura confirmada con cierre; PENDIENTE si queda una figura ganadora a punto de romper (entrada = nivel de ruptura). TP1 = 0.5 de la altura, TP2 = altura completa (objetivo de la estrategia), (Asunción) TP3 = 1.272 de la altura.` },
  {
    id: 'def-trendretest', name: 'Ruptura de tendencia + retesteo',
    rules: `RUPTURA DE LÍNEA DE TENDENCIA CON RETESTEO (estrategia original)
Indicadores: línea de tendencia y Fibonacci (extensiones). Temporalidades de entrada: M1/M3 (aplícala en la temporalidad visible).
Zonas a marcar: la línea de tendencia con 3 o más toques (en trendlines) y, en marks con nombres exactos: Zona de ruptura y Zona de retesteo (con p y p2).
Pasos:
1. Trazar la línea de tendencia con 3 o más toques.
2. Esperar la ruptura de la línea.
3. Esperar el retesteo de la línea rota.
4. Entrada con vela de reversión en el retesteo.
5. Stop al otro lado de la línea.
6. TP1, TP2 y TP3 con Fibonacci.
7. Mover a break-even al alcanzar TP1 (indícalo en el resumen).
Cómo aplicarlo: ACTIVA si el precio está en el retesteo con vela de reversión. PENDIENTE si rompió y aún no vuelve al retesteo (entrada = línea rota).
(Asunción) TP1 = extensión 1.0, TP2 = extensión 1.272 y TP3 = extensión 1.618 del impulso previo a la ruptura (distancia del último extremo a la línea rota).` },
];

// BORRADOR (no activa): Cuadrícula de Gann. No se incluye en DEFAULT_STRATEGIES hasta validar cómo debe funcionar exactamente.
export const GANN_DRAFT: Strategy[] = [
  {
    id: 'def-gann', name: 'Cuadrícula de Gann',
    rules: `CUADRÍCULA DE GANN (caja, abanico, Cuadrado del 9 y tiempo)
Indicadores: la app calcula por ti, sobre la última oscilación ZigZag, los bloques «GANN …» (caja, abanico, Cuadrado del 9 y tiempo), más ATR y estructura. Úsalos tal cual, sin recalcularlos.
Principio: precio y tiempo están en equilibrio cuando el precio respeta la diagonal 1x1 (un precio por una vela, auto-escalada a la oscilación). Sobre la 1x1 manda el lado comprador; bajo ella, el vendedor. Al perder una línea del abanico, el precio cae a la siguiente.
Zonas a marcar con estos nombres exactos (marks): «Gann 1/2» (nivel 1/2 de la caja), «Gann 3/8», «Gann 5/8» (con p), «Gann 1/3» y «Gann 2/3», «Gann 1x1 hoy» (valor de la 1x1 en la vela actual), «Cuadrado 9 soporte» y «Cuadrado 9 resistencia» (los niveles cardinales 90°/180° más cercanos al precio), y «Gann objetivo 1.25». En trendlines dibuja, con los valores dados por el bloque, las líneas 1x1, 2x1 y 1x2 (y 1x4 si cabe) desde el origen hasta la vela actual.
Pasos:
1. Identificar la oscilación base (la da el bloque «GANN oscilación base») y su dirección.
2. Comprobar la posición del precio frente a la 1x1 y entre qué ángulos del abanico está.
3. Buscar confluencia entre un ángulo del abanico, un nivel de la caja (1/2, 3/8, 5/8, 1/3, 2/3) y un nivel del Cuadrado del 9: una confluencia de 2 o 3 es la zona de entrada.
4. Entrada en la confluencia a favor de la tendencia (precio rebotando sobre la 1x1 o sobre el nivel 1/2 en alcista; bajo la 1x1 o el 1/2 en bajista), con vela de rechazo.
5. Stop al otro lado del ángulo siguiente del abanico o del nivel de caja siguiente (mínimo 0.5 ATR de margen).
6. Comprobar el tiempo: si el nivel de entrada coincide con una ventana de tiempo Gann (número Gann ±1 vela desde el último extremo), sube la probabilidad; si el tiempo ya está agotado (más de 1.5 veces la duración de la oscilación sin avance), bájala.
7. Si el precio pierde la 1x1 con cierre y la 1x2 no sostiene, la tendencia se debilita: busca la operación contraria o no operes.
En checks lista: posición vs la 1x1, confluencias encontradas (con precios), ventana de tiempo y si hay vela de rechazo. ACTIVA si el precio está en la confluencia con vela de rechazo; PENDIENTE si la confluencia está cerca y falta que llegue (entrada = el nivel de confluencia).
(Asunción) TP1 = nivel de caja siguiente en la dirección de la operación, TP2 = extremo de la oscilación base (nivel 1 de la caja) y TP3 = extensión 1.25 (si la operación va en contra, usa 1/2 de la caja, el origen y el 1.25 inverso). Cuadrado del 9: se usa como mapa de soportes y resistencias, no como señal por sí solo.` },
];

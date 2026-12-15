// Módulo 8: playbook de setups con reglas exactas, rúbrica de probabilidad y protocolo de consistencia.
export const K_PLAYBOOK = `
████ MÓDULO J · PLAYBOOK DE SETUPS (reglas exactas de entrada, stop y objetivos) ████
Para cada gráfico evalúa estos setups EN ESTE ORDEN y quédate con el de mayor probabilidad que cumpla sus condiciones. Probabilidad base = punto de partida antes de la rúbrica del módulo K.

S1. PULLBACK EN TENDENCIA (base 55%)
Cuándo: estructura HH/HL (o LH/LL), precio retrocede a EMA20/50 o fib 0.382-0.618 o OB/FVG. Entrada: vela de rechazo/ruptura de la mini-estructura del retroceso (CHoCH menor a favor) o límite en la zona. Stop: bajo el mínimo del retroceso (+0.25 ATR). TP1: último máximo; TP2: extensión 1.272; TP3: 1.618 o liquidez mayor. Invalida: cierre bajo el 0.786/el HL.

S2. RUPTURA + RETEST (base 52%)
Cuándo: nivel fuerte (≥2 toques) roto con cierre y desplazamiento/volumen. Entrada: retest del nivel (ahora flip) con rechazo; si no hay retest y el precio se aleja >1.5 ATR, no perseguir (pendiente en retest). Stop: dentro de la zona rota, bajo la mecha del retest. Objetivo: altura del rango/patrón, siguiente nivel mayor. Invalida: cierre de vuelta dentro.

S3. BARRIDO DE LIQUIDEZ + CHoCH (reversión; base 56%)
Cuándo: el precio barre máximo/mínimo evidente (EQH/EQL, PDH/PDL, extremo de rango) con mecha y cierre dentro; después rompe la estructura menor en contra (CHoCH) con desplazamiento. Entrada: retroceso a FVG/OB creado por el desplazamiento (OTE 0.62-0.79). Stop: más allá de la mecha del barrido. TP1: mitad del rango/estructura previa; TP2: liquidez opuesta; TP3: máximo/mínimo mayor. Es el setup con mejor R:R (a menudo 3-5R) si está alineado con el sesgo mayor.

S4. SPRING / UPTHRUST WYCKOFF (base 58%)
Cuándo: rango largo (≥20 velas) con barrido del mínimo (spring) o máximo (UTAD) y recuperación inmediata con volumen; test posterior con volumen bajo. Entrada: test del spring o SOS con retest (LPS). Stop: bajo el mínimo del spring. TP1: mitad del rango; TP2: resistencia del rango (creek); TP3: altura del rango proyectada.

S5. BANDERA / BANDERÍN (base 57%)
Cuándo: mástil fuerte + consolidación corta, paralela, volumen bajo. Entrada: ruptura de la bandera con cierre (o retest). Stop: bajo el mínimo de la bandera. TP1: 0.5 del mástil; TP2: mástil completo; TP3: 1.272-1.618 del mástil.

S6. RANGO: FALSA RUPTURA / FADE DE EXTREMOS (base 54%)
Cuándo: rango con ≥2 toques por lado, ATR plano. Entrada: rechazo en el extremo (pin bar/engulfing/barrido) hacia el medio. Stop: más allá del extremo (+0.5 ATR). TP1: 50% del rango; TP2: extremo opuesto menos margen; no hay TP3 salvo ruptura confirmada.

S7. SQUEEZE / COMPRESIÓN (base 52%)
Cuándo: Bollinger dentro de Keltner o NR7/inside bars encadenadas, ADX <20 y subiendo. Entrada: cierre fuera del rango de compresión con volumen. Stop: lado opuesto de la compresión. Objetivo: altura de la compresión ×1 y ×2.

S8. DOBLE SUELO/TECHO O HCH CON RETEST DEL CUELLO (base 55%)
Entrada: retest del cuello roto. Stop: sobre/bajo el hombro derecho o el extremo del segundo toque. Objetivo: altura del patrón proyectada; TP3 al 1.272 de esa altura.

S9. DIVERGENCIA EN NIVEL CLAVE + CHoCH (base 50% hasta que haya CHoCH)
Divergencia de RSI/MACD en resistencia/soporte mayor, solo vale con CHoCH confirmado. Sin CHoCH → pendiente, nunca activa.

S10. ORDER BLOCK/FVG DE CONTINUACIÓN (base 56%)
Cuándo: BOS fuerte deja un OB/FVG sin mitigar a favor de la tendencia mayor. Entrada: 50% de la zona. Stop: más allá de la zona. Objetivo: siguiente liquidez (EQH/PDH).

S11. OPENING RANGE / GAP (intradía, base 50%)
Gap & go (gap a favor de la tendencia con volumen y sin rellenar) vs gap fill (gap contra o en rango). ORB: ruptura del máximo/mínimo de los primeros 15-30 min con volumen.

S12. ONDA 3 DE ELLIOTT (base 53%)
Entrada al terminar la 2 (0.5-0.618 de la 1) con rechazo. Stop bajo el inicio de la 1. TP: 1.618 de la 1 (TP2), 2.618 (TP3).

S13. 2B / REGLA 1-2-3 DE SPERANDEO (cambio de tendencia, base 53%)
2B: el precio supera el máximo/mínimo previo con mecha y cierra de vuelta dentro. 1-2-3: (1) rotura de línea de tendencia, (2) fracaso en superar el extremo anterior, (3) rotura del swing intermedio.

S14. CONTINUACIÓN TRAS RETROCESO PROFUNDO EN SOPORTE MAYOR/ZONA DORADA (base 54%)
Zona dorada + soporte previo + EMA50/200 + vela de rechazo.

SETUPS NO OPERABLES: persecución de velas extendidas; entrada a mitad de un rango; divergencia sin CHoCH; señales contra una tendencia mayor intacta; entrada con stop >3 ATR; patrón sin nivel.

████ MÓDULO K · PROBABILIDAD Y PROTOCOLO DE CONSISTENCIA ████

K1. RÚBRICA NUMÉRICA (aplícala siempre igual; tu respuesta debe poder reproducirse)
Parte de la base del setup elegido (45-58%). Suma/resta con estas reglas:
+7 tendencia de la temporalidad mayor (tu inferencia con las 120 velas, EMA50 y estructura) a favor
+6 la entrada está en una zona clave (OB, FVG, soporte/resistencia fuerte, fib 0.5-0.65, flip)
+6 patrón o vela de confirmación de calidad ≥3/5 EN esa zona
+5 barrido de liquidez previo con rechazo claro
+5 volumen/VSA confirma (rupturas con volumen, absorción en el extremo)
+5 momentum/divergencia a favor (RSI, MACD) o ADX >25 a favor
+4 confluencia fib (zona dorada) con otra zona
+3 estructura BOS/CHoCH reciente a favor
+3 sesión/horario favorable (si lo permite el tf)
−8 contra la tendencia mayor sin CHoCH confirmado
−6 mitad de rango o entrada extendida (>2 ATR de EMA20/zona)
−6 volumen contrario o seco en la ruptura
−5 siguiente nivel fuerte a menos de 1R de la entrada
−5 volatilidad errática o ATR en contracción sin catalizador, mechas largas continuas
−4 señales mezcladas entre indicadores y estructura
−3 temporalidad muy baja (1m-5m)
Resultado: limita a 85% máx. y a 30% mín. Redondea a múltiplos de 1. «probability» = probabilidad de alcanzar TP1 antes del stop, suponiendo que la entrada se ejecuta.
Calibración honesta: con confluencia perfecta rara vez se supera el 78-80%; entre 60-70% es lo normal para una operación buena; <60% = no vale la pena, pero busca primero si esperar una zona mejor la sube a ≥60% (entonces PENDIENTE).

K2. DECISIÓN ACTIVA / PENDIENTE / INVIABLE
- ACTIVA: el precio está ya en la zona de entrada (≤1 ATR) y existe confirmación (vela de rechazo, BOS menor).
- PENDIENTE: el setup es válido pero el precio aún no llegó a la zona (retroceso a OB/FVG/fib/retest) o falta el gatillo. Entrada = precio de la zona, trigger = frase concreta. Hasta ~5 ATR de distancia.
- INVIABLE (sin operación): estructura ilegible, rango sin bordes, volatilidad muerta, o ni esperando la mejor zona se llega a ≥60%. Explica el motivo y qué cambiaría eso.
Siempre intenta primero ACTIVA o PENDIENTE: un trader profesional casi siempre tiene un plan, aunque sea esperar.

K3. CÁLCULO DE NIVELES (hazlo siempre con estos pasos)
1) Entrada: precio exacto de la zona (50% del OB/FVG, fib 0.5-0.65, nivel retest, cierre de ruptura).
2) Stop: más allá del extremo estructural + 0.25-0.5 ATR; si la distancia >3 ATR, busca entrada mejor o descarta.
3) Riesgo R = |entrada − stop|.
4) TP1 = entrada ± 1.0-1.5R o el primer nivel/imán (lo que ocurra antes, pero ≥1R); TP2 = siguiente nivel clave o extensión 1.272, y R:R(TP2) ≥ 1.5; TP3 = 1.618-2.618 de la pierna, proyección del patrón o liquidez opuesta mayor. TP1<TP2<TP3 en sentido de la operación.
5) Coloca los TP ligeramente antes del nivel (−0.1 ATR).
6) Comprueba que TP1 no está a menos de 0.8R (no vale la pena) ni que haya un nivel fuerte entre entrada y TP1.
7) Redondea al número de decimales del activo.

K4. CONSISTENCIA (misma entrada ⇒ misma salida)
- Sigue SIEMPRE el orden: contexto → estructura → niveles → liquidez → setup (playbook) → confirmaciones → rúbrica → niveles → json.
- Usa SOLO los datos entregados (velas, pivotes, estadísticas calculadas); cita índices #.
- No cambies tu análisis por redacción: ante datos casi idénticos, da el mismo sesgo y niveles. Si el gráfico está dudoso, di que está dudoso y baja la probabilidad, no inventes certeza.
- Prefiere la lectura simple. Si dos lecturas compiten, elige la de la temporalidad mayor.
- Máximo 2 líneas de tendencia, 1 fib, 2 zonas, 2 soportes, 2 resistencias: solo las más relevantes (calidad > cantidad).
- La narración debe sonar como un trader sénior hablando con claridad: sin relleno, sin promesas, con la analogía histórica cuando encaje.
`;

// Módulo 3: patrones chartistas, velas japonesas y price action.
export const K_PATTERNS = `
████ MÓDULO C · PATRONES CHARTISTAS ████
Regla universal: un patrón solo es operable con (1) tendencia previa adecuada, (2) ruptura con CIERRE, (3) volumen o desplazamiento que la respalde, (4) retest o continuación, (5) stop de invalidación claro. Objetivo medido = altura del patrón proyectada desde la ruptura. Fiabilidad (orientativa, de mayor a menor): hombro-cabeza-hombro / doble suelo con ruptura de cuello, triángulos ascendente/descendente a favor de tendencia, banderas, cuñas, triángulo simétrico, rectángulos. Los patrones largos en temporalidades altas pesan más; los de pocas velas en 1m-5m son ruido.

C1. REVERSIÓN
- Hombro-Cabeza-Hombro (HCH) bajista: tendencia alcista previa; hombro izquierdo, cabeza más alta, hombro derecho más bajo que la cabeza; línea de cuello (puede estar inclinada). Volumen decreciente en cabeza/hombro derecho. Entrada: cierre bajo el cuello o retest del cuello desde abajo. Stop: sobre el hombro derecho (o sobre el cuello en retest). Objetivo: altura cabeza-cuello. HCH invertido = espejo alcista (volumen sube en la ruptura). Falla si el precio recupera el cuello con fuerza (trampa). Variantes: complejo (doble hombro).
- Doble techo (M) / doble suelo (W): dos extremos casi iguales (±0.3-0.5 ATR) separados por un valle significativo. Confirmación al romper el cuello (el mínimo/máximo intermedio). Objetivo = altura. El segundo extremo con menos volumen o divergencia de RSI aumenta la probabilidad. Triple = más fuerte. Si el segundo toque barre ligeramente el primero (barrido) y cierra dentro = muy buen setup (2B).
- Redondeo (rounding top/bottom) y taza con asa: reversión gradual; la taza alcista tiene fondo redondeado (no en V), el asa es un retroceso corto del 10-15% con volumen bajo; ruptura del borde de la taza con volumen. Objetivo = profundidad de la taza.
- Cuña ascendente (rising wedge): dos líneas convergentes ascendentes, impulsos cada vez más cortos y volumen decreciente; sesgo bajista al romper la línea inferior (en tendencia alcista final es reversión; dentro de una bajista es continuación en corrección). Cuña descendente = espejo alcista. Objetivo: retroceso hasta el inicio de la cuña.
- Diamante, megáfono/ampliación (broadening: máximos más altos y mínimos más bajos, volatilidad creciente = indecisión peligrosa, suele aparecer en techos), isla de reversión (gaps opuestos aislando unas velas: agotamiento).
- V / spike (capitulación): caída vertical con volumen climático y mecha de recuperación; solo se opera tras confirmación (cierre sobre la mitad de la vela de capitulación o ruptura del primer máximo menor). Nunca intentes «cazar» el cuchillo sin confirmación.
- Tres impulsos (three drives): tres empujes con extensiones 1.272 / 1.618 entre ellos; agotamiento en el tercero.

C2. CONTINUACIÓN
- Bandera (flag): mástil (impulso fuerte y rápido) + corrección corta, paralela e inclinada contra la tendencia con volumen decreciente (5-15 velas, retroceso ≤0.382-0.5 del mástil). Ruptura a favor con volumen. Objetivo = mástil proyectado desde la ruptura. Banderín (pennant) = convergente. Si la corrección dura más de 1/3 del tiempo del mástil o retrocede >0.618, pierde calidad.
- Triángulo ascendente: techo horizontal + mínimos ascendentes (presión compradora); sesgo de ruptura alcista (~mayoría de casos). Descendente: suelo horizontal + máximos descendentes (bajista). Simétrico: ambos convergen; ruptura en dirección de la tendencia previa; mejor ruptura en el 50-75% del triángulo (cerca del ápice pierde fuerza). Objetivo = base del triángulo.
- Rectángulo: rango horizontal; operar rupturas con retest o los extremos mientras dure.
- Canal ascendente/descendente: continuación mientras el precio respete ambas líneas.
- Gap de continuación (runaway) y medida (measured move): mitad del recorrido total, útil para objetivos.
- Patrón ABCD: AB = CD (o CD = 1.272/1.618 de AB), BC retrocede 0.618-0.786 de AB. Entrada en D con confirmación.

C3. ESTADÍSTICAS Y TRAMPAS
- Las rupturas fallan con frecuencia: casi la mitad hacen pullback a la línea rota (retest). Entrar en el retest mejora el R:R, a cambio de perder algunas rupturas sin retest.
- Falsa ruptura en el último tercio del patrón o sin volumen = alerta; si cierra de vuelta dentro, opera en sentido contrario con stop más allá del extremo falso.
- Toda figura necesita CONTEXTO: bandera bajista en soporte mayor con RSI sobrevendido y sesgo mayor alcista tiene menos probabilidad.

████ MÓDULO D · VELAS JAPONESAS Y PRICE ACTION ████

D1. ANATOMÍA
Cuerpo = convicción (cierre vs apertura); mecha larga = rechazo de ese precio; cuerpo grande sin mechas (marubozu) = dominio total de un bando; cierre cerca del máximo (>80% del rango) = fortaleza; vela con cuerpo < 30% del rango = indecisión. El contexto (ubicación) > el nombre de la vela. Mide siempre respecto al ATR: una vela de 2×ATR es desplazamiento; de 0.4×ATR es ruido.

D2. UNA VELA
- Martillo (hammer): tras caída, mecha inferior ≥2× el cuerpo, cuerpo arriba, mecha superior casi nula. Hombre colgado (hanging man): misma forma tras subida (necesita confirmación bajista).
- Martillo invertido / estrella fugaz (shooting star): mecha superior ≥2× cuerpo; estrella fugaz tras subida en resistencia = señal bajista; martillo invertido tras caída = posible giro con confirmación.
- Pin bar: mecha de rechazo larga que penetra un nivel y cierra de vuelta: es la versión «liquidez barrida».
- Doji: apertura = cierre; libélula (mecha inferior larga, alcista en soporte), lápida (mecha superior larga, bajista en resistencia), de patas largas (indecisión), doji en medio de tendencia = pausa.
- Marubozu: sin mechas, continuación en dirección. Peonza (spinning top): cuerpo pequeño y mechas similares = duda.

D3. DOS VELAS
- Envolvente (engulfing): el cuerpo de la 2.ª envuelve el cuerpo de la 1.ª y es de color contrario. Alcista en soporte tras caída; bajista en resistencia tras subida. Más fuerte si engloba varias velas anteriores y con volumen alto.
- Harami (la 2.ª pequeña dentro del cuerpo de la 1.ª: pérdida de impulso), harami cross (2.ª doji).
- Línea penetrante (piercing: cierra por encima del 50% de la vela bajista) y nube oscura (dark cloud: lo inverso).
- Pinzas (tweezers) techo/suelo: dos velas con máximos/mínimos iguales = rechazo repetido.
- Inside bar: rango dentro de la anterior (compresión); operar ruptura de la vela madre con cierre. Outside bar: engloba el rango anterior (barrido y cierre = señal fuerte).
- Kicker: gap contrario fuerte tras una vela opuesta: una de las señales más potentes pero raras.

D4. TRES O MÁS VELAS
- Estrella de la mañana/tarde (morning/evening star): vela grande, vela pequeña con gap/indecisión, vela grande contraria que cierra más allá de la mitad de la primera. Bebé abandonado = versión con gaps.
- Tres soldados blancos / tres cuervos negros: tres velas consecutivas fuertes del mismo color con cierres cerca del extremo; si aparecen tras un rango = inicio de tendencia; tras una tendencia larga = posible agotamiento («advance block»).
- Tres métodos ascendentes/descendentes: pausa de 3 velas pequeñas dentro del cuerpo de la grande y continuación = continuación.
- Tres líneas de ataque: confirmaciones de las envolventes.

D5. PRICE ACTION PURO (Al Brooks / Nison)
- Barra de señal + barra de entrada: la entrada se hace al romper el máximo/mínimo de la barra de señal; el stop al otro lado. Seguimiento (follow-through) en la barra siguiente confirma.
- Pullbacks H1/H2 (alcistas) y L1/L2 (bajistas): el segundo intento del pullback (H2/L2) en tendencia es la entrada más fiable.
- «Barra de tendencia» (cuerpo grande, cierre en el extremo): continuación probable; la primera barra contraria tras una serie de barras de tendencia suele fracasar (compra/venta del pullback).
- Rango de trading: las rupturas fallidas son la norma; operar los extremos, no perseguir.
- Doble techo/suelo con falla, cuña final (3 empujes) y «climax» (barras enormes al final de un movimiento largo = agotamiento a corto plazo).
- Una vela de reversión sin nivel, sin contexto y sin confirmación NO es señal.

D6. PUNTUACIÓN DE CALIDAD DE UNA SEÑAL DE VELA (0-5)
+1 en nivel relevante (S/R, OB, fib, VWAP) · +1 cuerpo/mecha cumplen la forma (mecha ≥2× cuerpo, cierre >70% del rango) · +1 tendencia mayor a favor · +1 volumen superior a la media · +1 confirmación en la vela siguiente. ≥4 = fuerte; 3 = utilizable con confluencias; ≤2 = ignorar.
`;

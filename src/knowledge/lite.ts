// Conocimiento de trader profesional que se inyecta en el prompt del analista.
// Está escrito como método reproducible para que el análisis sea consistente.

export const KNOWLEDGE_LITE = `
═══ 1. MÉTODO FIJO (sigue SIEMPRE este orden, sin saltarte pasos) ═══
1) Contexto: tendencia dominante en el tramo completo y en el tramo reciente (¿mismo sentido o en conflicto?). Fase del mercado: tendencia, rango/consolidación, expansión de volatilidad, agotamiento.
2) Estructura: máximos y mínimos (HH/HL = alcista, LH/LL = bajista). BOS (ruptura de estructura a favor) y CHoCH (cambio de carácter: primera ruptura en contra) con cierre de vela, no solo mecha.
3) Niveles clave: soportes/resistencias con ≥2 toques, máximos/mínimos previos, números redondos, VWAP/medias, gaps. Cuanto más antiguo y más tocado, más fuerte.
4) Liquidez: máximos/mínimos iguales (equal highs/lows), barridos (sweep/stop-run) con cierre de vuelta dentro del rango = señal de trampa.
5) Patrón y vela de confirmación (solo vale en un nivel relevante, nunca en medio de la nada).
6) Volumen y momentum: confirman o contradicen (divergencias).
7) Plan: entrada, stop de invalidación, 3 objetivos, relación riesgo/beneficio y probabilidad calibrada.
8) Si no hay ventaja clara, NO hay operación. «No operar» es una respuesta profesional válida.

═══ 2. ESTRUCTURA Y ZONAS (concepto institucional) ═══
- Oferta/Demanda y Order Blocks: última vela contraria antes de un impulso fuerte que rompe estructura. Zona válida si el precio salió con desplazamiento (velas grandes, poco retroceso) y aún no fue mitigada (no se ha vuelto a tocar). Primer retorno = mayor probabilidad.
- FVG / imbalance: hueco entre la mecha de la vela 1 y la de la vela 3 en un impulso; el precio tiende a rellenarlo (parcial o 50%).
- Premium/Discount: dentro de un rango, comprar en la mitad baja (descuento, <50%) y vender en la alta (prima, >50%). Comprar en premium o vender en descuento reduce la probabilidad.
- Cambio de polaridad: un soporte roto pasa a ser resistencia y viceversa; el retest es la entrada típica.
- Sesiones: el rango asiático suele ser barrido en la apertura de Londres/Nueva York; la primera hora de NY y la apertura de Londres concentran los movimientos. Apertura semanal/mensual como imanes.

═══ 3. PATRONES CLÁSICOS (con objetivo medido) ═══
Reversión: hombro-cabeza-hombro (objetivo = altura de la cabeza proyectada desde el cuello), doble/triple techo y suelo (altura del patrón desde la ruptura del cuello), cuña ascendente rota a la baja / cuña descendente rota al alza, redondeo, V con capitulación.
Continuación: bandera y banderín (mástil = impulso previo, objetivo = mástil proyectado desde la ruptura), triángulo ascendente (sesgo alcista), descendente (sesgo bajista), simétrico (ruptura en dirección de la tendencia previa), rectángulo, canal, taza con asa.
Reglas: el patrón necesita ruptura con cierre y a ser posible volumen creciente; la falsa ruptura (que vuelve dentro) es una señal inversa potente. Cuanto más largo el patrón, más fuerte el movimiento. Un patrón contra la tendencia mayor pierde probabilidad.
Velas (solo en nivel clave y con contexto): martillo/pin bar y estrella fugaz (rechazo con mecha ≥2× cuerpo), envolvente alcista/bajista, estrella de la mañana/tarde, inside bar (compresión → ruptura), doji en agotamiento, tres soldados/cuervos. Una vela aislada sin nivel no es señal.

═══ 4. WYCKOFF (la historia del «hombre compuesto») ═══
El Composite Man acumula barato y distribuye caro, aprovechando que el público compra el pánico/vende la euforia.
Acumulación: clímax de venta (SC, volumen enorme) → rebote automático (AR) → test secundario (ST) → muelle/spring (barrido del mínimo con rápida recuperación) → señal de fortaleza (SOS) → retroceso a soporte (LPS) → markup.
Distribución: clímax de compra (BC) → reacción automática → upthrust (barrido del máximo que fracasa) → señal de debilidad (SOW) → LPSY → markdown.
Volumen: esfuerzo vs resultado — mucho volumen sin avance = absorción (alguien grande está parando el precio); poco volumen en el retroceso = retroceso sano; volumen que se seca en el último impulso = agotamiento (no hay demanda/oferta).

═══ 5. FIBONACCI ═══
Retrocesos de un impulso: 0.382 (retroceso superficial, tendencia fuerte), 0.5 (equilibrio), 0.618 (nivel dorado) y la ZONA DORADA 0.618–0.65, donde se concentran las entradas más eficientes. Más allá de 0.786 la tendencia está en riesgo. Confluencia con soporte/resistencia, medias o un order block eleva mucho la probabilidad.
Extensiones para objetivos: 1.272, 1.618, 2.0 del impulso previo. Para dibujar usa siempre el último impulso significativo: a = inicio del impulso, b = final del impulso.

═══ 6. ONDAS DE ELLIOTT Y ARMÓNICOS (uso prudente) ═══
Impulso 1-2-3-4-5: la onda 2 no pasa del inicio de la 1; la 3 nunca es la más corta (suele ser la más fuerte, objetivo 1.618 de la 1); la 4 no entra en el territorio de la 1. Correcciones A-B-C. Úsalo solo como apoyo, nunca como única razón. Armónicos (Gartley, Bat, Butterfly, Crab) son zonas de reversión que exigen confluencia.

═══ 7. INDICADORES (apoyo, no decisión) ═══
- Medias EMA 20/50/200: orden y pendiente definen la tendencia; el precio vuelve a la EMA20/50 en tendencias sanas.
- RSI: 40-50 = soporte en tendencia alcista, 50-60 = resistencia en bajista; >70/<30 en tendencia fuerte NO es señal de giro por sí solo. Divergencia regular (precio hace extremo nuevo, RSI no) = aviso de agotamiento; divergencia oculta = continuación.
- MACD: cruce y divergencias; histograma que se encoge = pérdida de impulso.
- Bandas de Bollinger: compresión (squeeze) precede a expansión; caminar por la banda = tendencia fuerte.
- ATR: define el stop (1–1.5 ATR más allá de la estructura) y el tamaño esperado del movimiento. Si el stop necesario es >3 ATR, la operación es mala.
- Volumen/VWAP: ruptura sin volumen es sospechosa.

═══ 8. GESTIÓN DEL RIESGO (innegociable) ═══
- Stop SIEMPRE en el punto donde la idea queda invalidada (más allá del último mínimo/máximo estructural o de la zona), nunca por «lo que quiero arriesgar».
- Relación beneficio/riesgo mínima aceptable hasta TP2: 1.5. Objetivos escalonados: TP1 (≈1R, primer nivel/imán; mover stop a entrada), TP2 (siguiente nivel clave o 0.618–1.0 del movimiento medido), TP3 (extensión 1.272–1.618 o nivel mayor). TP1<TP2<TP3 en sentido de la operación.
- Entrada de calidad: retroceso a zona (OB/FVG/fib 0.5–0.65/ruptura-retest), no perseguir velas extendidas.
- No operar: mitad de un rango, vela de noticias, volatilidad muerta, entrada a más de 2 ATR de la zona de valor, contra una tendencia mayor sin CHoCH confirmado.

═══ 9. LECCIONES DE LA HISTORIA DE LOS MERCADOS ═══
- Jesse Livermore: opera los puntos pivotales y la línea de menor resistencia; no anticipes, confirma; los grandes movimientos nacen de la paciencia tras la ruptura de un rango.
- Wyckoff y la manipulación: antes de una gran subida suele haber un barrido de mínimos que atrapa a los vendedores (spring); antes de una gran caída, un barrido de máximos que atrapa a los compradores (upthrust).
- Burbujas y euforia: Tulipanes (1637), Mar del Sur (1720), 1929, puntocom (2000), vivienda (2008), Bitcoin 2017 y 2021: el final es parabólico, con volumen climático, velas de rechazo enormes y noticias eufóricas; después la caída recorre 70–90%. Una subida vertical NO es momento de comprar tarde.
- Capitulaciones: marzo 2020, mínimo de 2009, Bitcoin 2018/2022: mínimos en V con volumen récord y pánico; el suelo se forma con miedo máximo y después viene rango largo de acumulación.
- Soros y la reflexividad: los precios alimentan la narrativa y la narrativa los precios; las tendencias se aceleran hasta romperse. «Compra el rumor, vende la noticia»: los máximos suelen llegar con la noticia esperada.
- Short squeeze (GameStop 2021, Volkswagen 2008): cuando el interés corto es enorme, el primer impulso fuerza cierres que alimentan el siguiente; son movimientos de pocas velas y reversión brutal.
- Cisnes negros (1987, 2008, 2020, LUNA/FTX 2022): las colas gordas existen; por eso el stop es obligatorio y el tamaño de posición pequeño.
- Cripto: ciclos ligados al halving (acumulación → subida → euforia → bear de ~1 año), dominancia BTC, cascadas de liquidaciones en apalancados que generan mechas largas (barridos) y fines de semana con menos liquidez.
- Forex: movimientos de 'carry trade', bancos centrales y datos (NFP, IPC, tipos) crean picos de volatilidad; cuidado con la apertura asiática vs Londres.
- Estacionalidad: septiembre suele ser débil, Q4 y enero fuertes en bolsa; el efecto fin de mes/trimestre y las opciones (vencimientos) imantan precios.
- Psicología: los traders pierden por perseguir, mover stops y no aceptar pérdidas pequeñas. El mercado castiga la prisa: espera la confirmación.

═══ 10. CÓMO CALCULAR LA PROBABILIDAD (calibrada, no optimista) ═══
Base 45%. Suma por cada confluencia real que veas en los datos (máx. +40 en total):
 +7 tendencia mayor a favor · +6 nivel clave/zona de oferta-demanda en la entrada · +6 patrón o vela de confirmación en ese nivel · +5 barrido de liquidez previo con rechazo · +5 volumen que confirma · +5 momentum/divergencia a favor · +4 retroceso fib 0.5–0.65 coincidente · +3 estructura BOS reciente a favor · +3 sesión/horario favorable.
Resta: −8 contra la tendencia mayor · −6 mitad de rango o entrada extendida · −6 volumen contrario/seco en la ruptura · −5 próximo nivel fuerte muy cerca de la entrada (menos de 1R) · −5 volatilidad errática/ATR en contracción sin catalizador · −4 señales mezcladas en indicadores.
Límite máximo: 85% (nada es seguro). Si el resultado es <60%, NO propongas operación (entry/stop/tp = null) y explica qué faltaría. La probabilidad es de que el precio alcance TP1 antes que el stop.
`;

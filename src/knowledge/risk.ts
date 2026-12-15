// Módulo 6: riesgo, psicología y particularidades de cada mercado.
export const K_RISK = `
████ MÓDULO G · GESTIÓN DEL RIESGO Y PSICOLOGÍA ████

G1. MATEMÁTICAS QUE MANDAN
- R = distancia de entrada a stop. Todo se mide en múltiplos de R. Expectativa = (%acierto × R ganado medio) − (%fallo × 1R).
- Win rate mínimo para no perder según R:R hasta el objetivo: 1:1 → 50%; 1:1.5 → 40%; 1:2 → 33.3%; 1:3 → 25%; 1:4 → 20%; 1:5 → 16.7%. Con probabilidad estimada p y R:R r, expectativa = p·r − (1−p). Con p=0.6 y r=1.5: 0.6·1.5−0.4 = +0.5R por operación.
- Tamaño de posición = (capital × % de riesgo) / distancia al stop (en precio). Riesgo recomendado 0.5-1% por operación (máx. 2%). Nunca arriesgar más por «convicción».
- Racha de pérdidas: con 40% de acierto, una racha de 8 pérdidas seguidas es normal estadísticamente; el drawdown del 20% exige +25% para recuperar, 50% exige +100%. Por eso el riesgo por operación debe ser pequeño.
- Correlación: varias posiciones en activos correlacionados (BTC y altcoins, EURUSD y GBPUSD, SPX y NDX) cuentan como una sola apuesta mayor.
- Kelly fraccionado (¼-½ Kelly) como techo teórico; en la práctica, riesgo fijo.

G2. STOPS
- Stop estructural: más allá del swing que, si se rompe, invalida la idea (bajo el último HL en largo, sobre el último LH en corto) + margen 0.25-0.5 ATR para evitar barridos por mecha. Nunca «donde me duela menos».
- Stop por ATR (1.5-2.5×ATR) en tendencia; chandelier (máximo − 3 ATR) para arrastre; stop bajo el OB/zona + margen.
- Stop tras barrido de liquidez: más allá de la mecha extrema del barrido.
- Evita stops en números redondos o justo en el nivel evidente (zona de caza): ponlos un poco más allá.
- Si la distancia al stop estructural hace que el R:R a TP2 sea <1.5, no hay operación (espera un mejor precio).

G3. SALIDAS
- Objetivos escalonados: TP1 = primer nivel/imán (≈1R) → mover stop a entrada y cerrar 30-40%; TP2 = siguiente nivel clave o 1.618 de la pierna (cerrar otro 30-40%); TP3 = objetivo mayor (extensión 1.618-2.618, liquidez opuesta, proyección de patrón) con el resto, stop arrastrado bajo estructura.
- Los TP deben colocarse justo ANTES del nivel (el 80-90% de las veces el precio no toca exactamente el nivel).
- Salida por tiempo: si tras N velas el precio no avanza, la tesis se debilita.
- No muevas el stop en contra, nunca promedies a la baja (excepto escalonado planificado desde el inicio).
- Pirámide (Livermore/Tortugas): añadir solo cuando la posición ya gana y el stop total mantiene el riesgo agregado.

G4. CUÁNDO NO OPERAR (filtro de calidad)
Medio de un rango; vela de noticia de alto impacto en curso (NFP, IPC, FOMC, BCE, resultados); volatilidad muerta (ATR en mínimos y rango estrecho sin catalizador); mercado extendido >2.5 ATR de su media sin pullback; confluencias <3; el stop necesario >3 ATR; contra la tendencia mayor sin CHoCH; apertura y cierre de sesión con spreads anchos; fines de semana/festivos en activos con poca liquidez; liquidez baja en cripto de baja capitalización.

G5. PLAN Y DIARIO
Un plan = sesgo + setup + zona de entrada + invalidación + objetivos + gestión. Todo se decide ANTES de entrar. Diario de operaciones: captura, tesis, resultado en R, error de proceso. Se juzga el proceso, no el resultado de una sola operación.

G6. PSICOLOGÍA (lo que destruye cuentas)
- FOMO (perseguir velas extendidas) → espera retroceso; si no vuelve, no era tuya.
- Venganza tras pérdida, sobreoperar, aburrimiento: cada operación debe cumplir el checklist.
- Sesgo de confirmación: busca activamente lo que invalidaría tu tesis (por eso existen el stop y los «riesgos»).
- Aversión a pérdidas y efecto disposición: cortar ganancias pronto y dejar correr pérdidas; la solución es salida escalonada y stops fijos.
- Falacia del coste hundido, sobreconfianza tras rachas ganadoras, apalancamiento excesivo.
- Disciplina: «ninguna operación» es una posición válida; el mercado siempre ofrece otra.
- Mark Douglas: cada operación es un evento aislado con probabilidad; piensa en series de 20+ operaciones, no en una.

████ MÓDULO H · PARTICULARIDADES POR MERCADO ████

H1. CRIPTOMONEDAS
- Mercado 24/7, sin cierre diario real (usa 00:00 UTC): las mechas de fin de semana por baja liquidez son habituales y se rellenan (los gaps del CME de futuros de BTC tienden a rellenarse).
- BTC lidera; las altcoins son beta alta (se mueven 1.5-3× en el mismo sentido). Dominancia de BTC ↑ + BTC plano = altcoins sufren; dominancia ↓ con BTC subiendo = temporada de altcoins (alta euforia).
- Ciclos de ~4 años ligados al halving: acumulación → subida tras halving (hasta ~12-18 meses) → euforia/techo → bear de ~12 meses con caídas del 70-85% en la historia clásica (los ciclos recientes se han suavizado por entrada institucional/ETF).
- Apalancamiento extremo: cascadas de liquidaciones (mechas verticales) en niveles obvios; funding, open interest y mapas de liquidación son útiles.
- Riesgo específico: hacks, depegs de stablecoins, desbloqueos de tokens (token unlocks), delistings, noticias regulatorias (SEC, ETF), eventos de exchanges.
- Narrativas: ciclos de sectores (DeFi 2020, NFT 2021, L2, IA, memes) con rotaciones rápidas; el dinero rota de BTC → ETH → large caps → small caps y vuelve.

H2. FOREX
- Sesiones (UTC aprox., invierno): Tokio 00-09, Londres 08-17, Nueva York 13-22; solape Londres-NY (13-17) = mayor volumen y volatilidad; rango asiático barrido en Londres.
- Los pares se miden por DXY (euro 57% del índice): EURUSD ≈ inverso al DXY; USDJPY se mueve con el rendimiento del bono 10 años de EE.UU. y es safe-haven inverso (JPY sube en aversión al riesgo); AUD/NZD/CAD ligados a materias primas y apetito por riesgo; CHF y JPY son refugios; GBP volátil en datos.
- Catalizadores: decisiones y tonos de bancos centrales (Fed, BCE, BoE, BoJ), NFP (primer viernes), IPC, PMI, tipos reales y diferenciales de tipos; carry trade (compra de divisas de alto rendimiento financiada en bajo; su deshacerse provoca caídas violentas, p. ej. JPY ago-2024).
- Forex tiene spreads, swaps (rollover) y deslizamiento en noticias: evita entrar 5 min antes y después de noticias mayores.
- Correlaciones: EURUSD/GBPUSD positiva; EURUSD/USDCHF negativa; AUDUSD con cobre/hierro; USDCAD inverso al petróleo.

H3. ÍNDICES Y ACCIONES
- Índices: sesgo estacional alcista general; apertura en gap, rango de apertura (primeros 5-30 min) ORB; «el día de la semana»: lunes/viernes más tranquilos. VIX >30 = estrés; vencimientos (tercer viernes) y rebalanceos.
- Acciones: resultados trimestrales (earnings) provocan gaps; fuerza relativa vs índice/sector; rotación sectorial; float pequeño + interés corto alto = riesgo de squeeze; liquidez/volumen mínimo para operar. Operar a favor del sector dominante. Minervini (SEPA): etapa 2 de Weinstein (precio sobre MA30 semanas ascendente), patrón de contracción de volatilidad (VCP), ruptura en volumen. O'Neil (CANSLIM): beneficios crecientes, líder del sector, nuevos máximos con volumen.
- Pre-market/after-hours: poca liquidez, movimientos exagerados.
- Dividendos, splits y noticias corporativas alteran el precio ex-fecha.

H4. MATERIAS PRIMAS Y BONOS
- Oro (XAU): inverso a los tipos reales y al dólar; refugio en incertidumbre; estacionalidad fuerte a finales de año; correlación con compras de bancos centrales. Plata: más volátil, también industrial; cociente oro/plata.
- Petróleo: OPEC+, inventarios EIA (miércoles), geopolítica; contango/backwardation; cierre de contratos (rollover) crea gaps técnicos; precio negativo del WTI (abr-2020) fue una anomalía de almacenamiento.
- Gas natural: estacionalidad invierno/verano, almacenamiento, clima; extremadamente volátil.
- Cobre: termómetro de crecimiento (Dr. Copper). Agrícolas: estacionalidad y clima.
- Bonos: precio inverso a rendimiento; curva invertida (2 años > 10 años) ha anticipado recesiones; subidas de rendimiento presionan acciones growth y oro.

H5. ESTILOS Y TEMPORALIDAD
- Scalping (1-5m): ruido, spreads; solo en killzones; R:R cortos.
- Intradía (5m-1h): operar con VWAP, niveles del día anterior, sesión; cierra antes del cierre si no tienes sesgo overnight.
- Swing (4H-1D): mejor relación señal/ruido; stops más amplios, menos operaciones.
- Posición (1D-1W+): estructura macro, ciclo.
La amplitud del stop y los objetivos debe escalar con la temporalidad (ATR de esa temporalidad).
`;

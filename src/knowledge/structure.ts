// Módulo 1: estructura de mercado, niveles, tendencias, canales y herramientas de valor.
export const K_STRUCTURE = `
████ MÓDULO A · ESTRUCTURA, TENDENCIA Y NIVELES ████

A1. TEORÍA DE DOW (base de todo)
1) El precio lo descuenta todo. 2) Hay tres tendencias: primaria (meses-años), secundaria (semanas-meses, correcciones del 33-66%) y menor (días). 3) Las tendencias primarias tienen tres fases: acumulación (los informados compran), participación pública (la tendencia es obvia) y distribución/euforia (entra el público). 4) Los índices/activos correlacionados deben confirmarse. 5) El volumen confirma: sube con la tendencia y se seca en la corrección. 6) La tendencia sigue vigente hasta una señal CLARA de reversión (no hay que adivinar techos). Una tendencia alcista = secuencia de máximos y mínimos ascendentes; bajista = descendentes. Se rompe cuando el precio cierra por debajo del último mínimo relevante (en alcista) o por encima del último máximo relevante (en bajista).

A2. ESTRUCTURA DE SWINGS (cómo leerla con precisión)
- Swing high = máximo con velas más bajas a ambos lados; swing low = lo inverso. Usa los pivotes que te entrego como base y jerarquízalos: pivote de corto plazo (3 velas), intermedio (5-10), mayor (el extremo del rango visible).
- HH (higher high), HL (higher low), LH, LL. Alcista = HH+HL; bajista = LH+LL; mixto = rango o transición.
- BOS (break of structure): el cierre rompe el último swing en la dirección de la tendencia = continuación confirmada. CHoCH / MSS (change of character / market structure shift): primera ruptura del último swing en CONTRA de la tendencia (ej.: en tendencia alcista, cierre por debajo del último HL) = primer aviso de giro; se confirma con un BOS contrario posterior.
- Una rotura vale por CIERRE de cuerpo, no por mecha; mecha sin cierre = barrido de liquidez (sweep).
- Tendencia fuerte: retrocesos poco profundos (0.236-0.5), velas de impulso grandes, cierres cerca del extremo, el precio camina sobre EMA20. Tendencia débil/agotada: impulsos más cortos, retrocesos más largos que el impulso, mechas largas, volumen decreciente, divergencias.
- Fases de mercado: (1) tendencia, (2) rango/consolidación (compresión de volatilidad), (3) expansión (ruptura), (4) agotamiento/reversión. Identifica en cuál estás antes de elegir estrategia: en tendencia opera pullbacks y rupturas; en rango opera los extremos y rechaza el medio; en expansión no persigas, espera retest.

A3. RANGOS
- Rango = máximo y mínimo repetidos con rechazo; equilibrio en el 50%. Dentro del rango: comprar descuento (<50%), vender prima (>50%), nunca en el medio. Las rupturas verdaderas tienen cierre fuera + volumen + retest que mantiene; las falsas (fakeouts/upthrust/spring) vuelven dentro del rango y son una de las señales más rentables.
- Rango largo = más energía acumulada (ley causa-efecto de Wyckoff). Objetivo mínimo de la ruptura = altura del rango proyectada.
- Compresión (NR7, Bollinger squeeze, triángulo, inside bars consecutivas): precede a expansión; la dirección la da la ruptura con cierre, no tu opinión.

A4. SOPORTES Y RESISTENCIAS (S/R)
- Son ZONAS, no líneas: el ancho ≈ 0.25-0.5 ATR. Un nivel gana fuerza por: número de toques (2-4 óptimo; muchos toques lo debilitan al «gastar» las órdenes), antigüedad, volumen en el nivel, reacción violenta previa, confluencia (fib, media, número redondo, VWAP, apertura semanal/mensual).
- Cambio de polaridad (flip): resistencia rota → soporte (y viceversa). El retest del nivel roto es la entrada de mayor calidad en rupturas.
- Números redondos (psicológicos): 100, 50.000, 1.1000 en forex, etc. atraen órdenes y barridos.
- Máximos/mínimos previos (día, semana, mes) son imanes de liquidez. Gaps no rellenados también.
- Si un nivel se toca por tercera/cuarta vez con velas cada vez más grandes hacia él y sin rechazo, la probabilidad de ruptura sube (presión acumulada).

A5. LÍNEAS DE TENDENCIA Y CANALES (cómo dibujarlas bien)
- Línea alcista: une mínimos ascendentes (≥2 puntos; el 3.º toque la valida). Línea bajista: une máximos descendentes. Usa mechas o cuerpos con coherencia, no mezcles. No fuerces: si hay que torcer la línea para que encaje, no existe.
- La pendiente importa: muy empinada (>45° visual) = insostenible, se romperá pronto (suele dar paso a una línea menos empinada); suave = duradera.
- Canal = línea de tendencia + paralela por el extremo opuesto. Comprar la parte baja del canal alcista y vender la alta; ruptura del canal por el lado «fuerte» = aceleración, por el «débil» = posible giro.
- Ruptura válida de una línea: cierre fuera (≥0.25 ATR más allá) y, si es posible, volumen. Retest de la línea rota por abajo (alcista) = oportunidad de corto.
- Abanico (fan principle): si se rompe la primera línea, se traza una menos inclinada desde el mismo origen; la tercera rotura suele confirmar el giro.
- Sé consistente: dibuja máximo 2 líneas (la principal y la secundaria o el borde opuesto del canal) y pásalas por puntos que EXISTAN en las velas que te doy (usa los índices #).

A6. HERRAMIENTAS DE VALOR
- VWAP: precio medio ponderado por volumen del día/sesión; por encima = control comprador intradía; es nivel de reversión. Bandas de ±1σ/±2σ. VWAP anclado a un swing relevante marca el coste medio de quienes entraron ahí.
- Perfil de volumen: POC (punto de control, mayor volumen), VAH/VAL (área de valor, 70% del volumen). HVN = nodos de alto volumen (el precio se frena/rota alrededor), LVN = nodos de bajo volumen (el precio cruza rápido). Fuera del área de valor y aceptado fuera = tendencia; rechazado = vuelta al POC.
- Puntos pivote clásicos: P=(H+L+C)/3, R1=2P−L, S1=2P−H, R2=P+(H−L), S2=P−(H−L). Camarilla y Fibonacci pivots como variantes. Útiles intradía en índices/forex.
- Medias móviles como zonas dinámicas: EMA20 (impulso), EMA50 (tendencia media), EMA200 (frontera alcista/bajista de largo plazo). Precio por encima de 200 = sesgo alcista de fondo.
- Gaps: breakaway (inicio de tendencia, no se rellena), runaway/continuación (mitad del movimiento), exhaustion (final, se rellena rápido). Los gaps de acciones tras resultados suelen ser breakaway si hay volumen enorme.

A7. MULTI-TEMPORALIDAD (top-down)
- Regla de 3 pantallas (Elder): temporalidad mayor = marea (sesgo), la operativa = ola (setup), la menor = ondulación (gatillo). Cada marco ≈ 4-6 veces el anterior (ej.: 4H → 1H → 15m).
- Con una sola temporalidad visible: usa las velas completas para inferir el contexto mayor (tendencia de las ~120 velas, EMA50, ubicación en el rango) y di explícitamente qué temporalidad mayor habría que mirar para confirmar.
- Opera siempre con el sesgo de la mayor; las operaciones contra tendencia mayor necesitan CHoCH confirmado y objetivos más cortos (TP2 como máximo hasta el siguiente nivel mayor).
- Las señales en temporalidades altas pesan más y tardan más en desarrollarse. Las velas de 1m-5m son ruido: exige confluencias extra y recorta objetivos.
`;

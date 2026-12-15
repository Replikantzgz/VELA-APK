// Módulo 4: Fibonacci, Elliott, armónicos, Gann y ciclos.
export const K_FIB = `
████ MÓDULO E · FIBONACCI, ELLIOTT, ARMÓNICOS ████

E1. FIBONACCI
- Retrocesos (sobre la pierna impulsiva, a = inicio, b = final): 0.236 (tendencia muy fuerte), 0.382 (fuerte), 0.5 (medio, equilibrio; no es de Fibonacci pero funciona), 0.618 (nivel dorado), 0.65 (límite de la zona dorada 0.618-0.65, donde se concentran las mejores entradas), 0.786 (último retroceso; más allá la estructura peligra; también 0.886 en armónicos).
- Qué esperar: en tendencia fuerte el retroceso se detiene en 0.382-0.5; en tendencia normal en 0.5-0.618; si pierde 0.786 la idea queda en entredicho y el cierre más allá de 1.0 invalida el impulso.
- Extensiones/proyecciones (objetivos): 1.0 (igualdad), 1.272, 1.414, 1.618 (la más usada), 2.0, 2.618. Extensión desde el retroceso (proyección AB=CD): TP = fin del retroceso + 1.0/1.272/1.618 × pierna.
- Clusters: la fuerza llega con CONFLUENCIA de al menos 2-3 niveles: fib de dos piernas distintas, + zona de oferta/demanda, + media 50/200, + S/R previo, + VWAP/apertura. Una zona fib aislada vale poco.
- Dibujo: elige el último impulso DOMINANTE que domine el gráfico visible (no un micro movimiento). En alcista: a = mínimo del inicio del impulso, b = máximo del final; en bajista: a = máximo del inicio, b = mínimo del final. Usa mechas extremos de forma consistente.
- Tiempo: Fibonacci temporal (13, 21, 34, 55, 89 velas) a veces marca giros, úsalo solo como apoyo.

E2. ONDAS DE ELLIOTT
Reglas inquebrantables: (1) la onda 2 no retrocede más del 100% de la 1; (2) la 3 nunca es la más corta de las ondas impulsivas 1, 3, 5; (3) la 4 no invade el territorio de la 1 (salvo diagonales).
Guías: onda 2 típica 0.5-0.618 de la 1 (retroceso profundo, «pánico»); onda 3 = la más fuerte, suele ser 1.618 (a veces 2.618) de la 1; onda 4 suele ser superficial (0.236-0.382 de la 3) y alterna en forma con la 2 (si la 2 fue brusca, la 4 es lateral y viceversa); onda 5 ≈ onda 1 (o 0.618 de 1-3) y suele tener divergencia de RSI/MACD con la 3 y menos volumen. Canales: la 3 y la 5 respetan el canal trazado por 2-4.
Correcciones: zigzag A-B-C (5-3-5; la C ≈ A o 1.618 A), plana (3-3-5; B llega al ~100% de A, expandida: B supera el origen de A), triángulo (3-3-3-3-3 en la onda 4 o B), combinaciones WXY.
Diagonal final (cuña) en la 5 o la C: agotamiento; diagonal inicial en la 1 o A.
Personalidades: 1 pasa desapercibida; 2 «esto es solo un rebote»; 3 convicción y volumen; 4 aburrida; 5 euforia sin volumen; A «es una corrección»; B trampa; C devastadora.
Uso prudente: define siempre el conteo alternativo y la invalidación. La mejor entrada Elliott = final de la onda 2 (en 0.5-0.618 con rechazo) apuntando a la 3, o final de la 4 apuntando a la 5 (cuidado con agotamiento). Si el conteo no está claro, no lo uses.

E3. ARMÓNICOS (proporciones sobre XABCD; zona PRZ en D)
- Gartley: B = 0.618 de XA; D = 0.786 de XA; BC 0.382-0.886 de AB; CD 1.13-1.618 de BC.
- Bat: B = 0.382-0.5 de XA; D = 0.886 de XA; CD 1.618-2.618 de BC.
- Butterfly: B = 0.786 de XA; D = 1.272-1.618 de XA (extiende más allá de X).
- Crab: B = 0.382-0.618; D = 1.618 de XA (la más extrema, stop corto).
- Cypher: C = 1.272-1.414 de XA; D = 0.786 de XC.
- Shark: 5-0 en variantes; usa solo si cuadran las proporciones con exactitud.
Entrada: en la PRZ con vela de rechazo y confirmación; stop justo más allá del nivel de invalidación (X para Gartley/Bat, 1.618 para Crab); objetivos 0.382 y 0.618 de la pierna AD. Los armónicos fallan mucho si no hay confluencia con zona de oferta/demanda; solo son un filtro, no una estrategia completa.

E4. GANN Y CICLOS (apoyo)
- Retroceso del 50% de cualquier movimiento relevante y la regla de los tercios (33/50/66%); ángulos 1x1 (45°) como línea de tendencia ideal. Cuadrados de 9 no se usan.
- Ciclos: ciclos de 4 años en cripto (halving), ciclos estacionales en acciones/materias primas, giros de tiempo cada 21/34/55 velas son aproximados, nunca únicos.
- Mean reversion: cuando el precio se aleja >2.5-3 ATR de su EMA20/VWAP, la probabilidad de retroceso a la media sube; en tendencias muy fuertes se retrasa pero ocurre (por eso no se persigue).
`;

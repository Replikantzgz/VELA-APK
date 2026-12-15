// Módulo 2: dinero institucional (SMC/ICT), liquidez y Wyckoff.
export const K_SMC = `
████ MÓDULO B · LIQUIDEZ, DINERO INSTITUCIONAL (SMC/ICT) Y WYCKOFF ████

B1. IDEA CENTRAL
Los grandes participantes necesitan contrapartida para ejecutar órdenes enormes. Esa contrapartida está donde se acumulan los stops y las órdenes pendientes del público: encima de máximos y debajo de mínimos evidentes. Por eso el precio «va a buscar» esa liquidez (barrido), la toma, y luego se mueve en la dirección real. Lectura práctica: no entres EN el extremo evidente; espera el barrido + rechazo + cambio de estructura.

B2. LIQUIDEZ
- BSL (buy-side liquidity): stops de vendedores y órdenes de ruptura de compradores sobre máximos. SSL (sell-side liquidity): bajo mínimos.
- Equal highs / equal lows (EQH/EQL): máximos o mínimos casi iguales = liquidez muy evidente y objetivo preferido de barrido.
- Niveles de liquidez: máximo/mínimo del día anterior (PDH/PDL), de la semana (PWH/PWL), del mes, de la sesión asiática, máximos/mínimos de rango, líneas de tendencia muy tocadas (liquidez «inducida»).
- Sweep (barrido): la mecha supera el nivel y el cierre vuelve dentro. Sweep + volumen + vela de rechazo + CHoCH en temporalidad menor = setup de reversión (turtle soup, spring, upthrust).
- Inducement: pequeño máximo/mínimo menor que atrae entradas anticipadas antes de que el precio vaya a la zona real; el precio lo barre antes del movimiento verdadero.

B3. ZONAS
- Order Block alcista (OB): última vela bajista antes de un impulso alcista fuerte que rompe estructura (BOS). Bajista: última vela alcista antes de un impulso bajista. Zona = cuerpo (entrada precisa) o cuerpo+mecha (zona amplia); la entrada óptima está en el 50% del OB. Válido si hubo desplazamiento (velas grandes, cierres limpios, poco solapamiento) y barrió liquidez antes. Mitigado = ya se volvió a tocar (pierde fuerza; el primer retorno es el bueno).
- Breaker block: OB que falló (el precio lo atravesó) y cambia de rol; el retest desde el otro lado es entrada de continuación del nuevo sentido.
- FVG (fair value gap) / imbalance: hueco entre la mecha de la vela 1 y la mecha de la vela 3 en un impulso (la vela 2 grande). Alcista: máximo de 1 < mínimo de 3. El precio tiende a volver a rellenarlo (completo o al 50% «consequent encroachment»). IFVG: FVG que se invierte al ser cerrado en contra.
- Zonas de oferta/demanda (Sam Seiden): base estrecha (1-3 velas pequeñas) + salida explosiva. Rally-base-drop/Drop-base-rally (reversión) y Rally-base-rally/Drop-base-drop (continuación). Mejor si: salida rápida, base corta, zona nueva (sin retests), liquidez barrida antes, alineada con tendencia mayor.
- Premium / Discount: del rango entre el último swing bajo y alto, el 50% es el equilibrio. Compras solo en discount (<50%), ventas solo en premium (>50%). OTE (optimal trade entry) = retroceso 0.62-0.79 de la pierna.
- Mitigation y rebalanceo: el precio vuelve a zonas de ineficiencia para «equilibrar»; las ineficiencias sin cubrir son imanes.

B4. TIEMPO
- Killzones (hora de Nueva York): Asia 20:00-00:00 (rango que luego se barre), Londres 02:00-05:00, Nueva York AM 07:00-10:00, cierre de Londres 10:00-12:00. En UTC suma 4-5 h según horario de verano. Los movimientos de mayor calidad nacen en la apertura de Londres y NY; el resto del día tiende a rango/retroceso.
- Power of Three (AMD): Acumulación (rango asiático) → Manipulación (Judas swing: falso movimiento contra la dirección real en la apertura de Londres/NY, barre liquidez) → Distribución (movimiento verdadero del día). Si el sesgo diario es alcista, la manipulación suele ser un barrido a la baja del mínimo asiático.
- Apertura diaria/semanal/mensual: si el precio está por encima de la apertura y el sesgo es alcista, se buscan compras en retrocesos hacia ella; barridos por debajo de la apertura son «manipulación» y no inversión del sesgo.
- Los viernes por la tarde, fines de semana y festivos cripto/forex: liquidez baja, mechas raras; reduce confianza.

B5. MODELOS DE ENTRADA (secuencia típica de alta probabilidad)
1) Sesgo en temporalidad mayor (tendencia + PD array: hacia dónde busca liquidez el precio).
2) Barrido de liquidez opuesta al sesgo (el «Judas» o stop run).
3) Desplazamiento fuerte con CHoCH/MSS en la temporalidad operativa (señal de que cambió el flujo de órdenes).
4) Retroceso a la zona que dejó el desplazamiento: FVG u OB (entrada al 50% o OTE 0.62-0.79).
5) Stop detrás del extremo barrido (o detrás del OB) + 0.25 ATR; objetivos en la liquidez opuesta (EQH/EQL, PDH/PDL, máximo del rango) y proyección 1.272-1.618.
Probabilidad sube con: alineación de sesgo mayor, barrido claro, desplazamiento con FVG, entrada en discount/premium correcto, killzone. Baja si no hubo barrido, si la zona está mitigada o si está a la mitad del rango.

B6. WYCKOFF COMPLETO
- Tres leyes: oferta y demanda; causa y efecto (el tamaño del rango de acumulación/distribución = potencial del movimiento posterior); esfuerzo vs resultado (volumen/velas grandes sin avance = absorción).
- Composite Man: el actor institucional que acumula en pánico y distribuye en euforia.
- Eventos: PS (parada preliminar), SC (clímax de ventas: volumen enorme, mecha larga), AR (rebote automático: define el techo del rango), ST (test secundario: menos volumen/amplitud), Spring (barrido del mínimo del rango con recuperación; tipo 1 con volumen alto, tipo 2 con volumen medio, tipo 3 «shakeout» sin barrer a fondo), Test del spring (cierre sobre el mínimo con volumen bajo), SOS (señal de fortaleza: vela de rango amplio y volumen que supera la resistencia), LPS (último punto de apoyo: retroceso corto con poco volumen que no pierde el soporte), BU/backup (retest del nivel roto), Creek (línea de resistencia del rango) e Ice (soporte).
- Fases: A (parar la tendencia previa), B (construir la causa, rango, tests), C (prueba: spring/upthrust), D (el precio rompe el rango dominando: SOS/LPS), E (salida del rango, tendencia).
- Distribución espejo: PSY, BC (clímax de compras), AR, ST, UT/UTAD (upthrust tras distribución: barrido del máximo que fracasa), SOW (señal de debilidad), LPSY (último punto de oferta), caída.
- Reacumulación/redistribución: rangos dentro de la tendencia; el precio se detiene sin cambiar de sesgo. Se reconocen porque los retrocesos mantienen los mínimos de la estructura y el volumen se seca en la caída.
- Objetivo de la fase: proyección de la altura del rango (método de contar figuras P&F simplificado: ancho del rango × 1 como objetivo mínimo).
- Lectura de volumen Wyckoff/VSA: volumen creciente en la ruptura, volumen decreciente en el retest; volumen enorme + vela estrecha en un extremo = absorción/parada; volumen bajo en el rebote tras una caída = no hay demanda real; barrido con volumen bajo = no hay oferta (spring débil de calidad).

B7. ERRORES COMUNES A EVITAR
- Ver order blocks en todas partes: solo cuenta el que originó un BOS/desplazamiento y no fue mitigado.
- Entrar en el barrido sin esperar confirmación de estructura (CHoCH) = ponerte frente a la liquidez que viene a tomarse.
- Operar SMC contra la tendencia mayor sin objetivos recortados.
`;

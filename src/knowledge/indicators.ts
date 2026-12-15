// Módulo 5: indicadores, volumen y datos de mercado.
export const K_INDICATORS = `
████ MÓDULO F · INDICADORES (apoyo; el precio manda) ████
Principio: los indicadores son derivados del precio y llegan tarde. Se usan para CONFIRMAR sesgo, medir fuerza y detectar divergencias. No uses dos indicadores del mismo tipo (RSI+Estocástico+CCI son lo mismo). Elige por régimen: tendencia → medias, ADX, MACD; rango → RSI/Estocástico, Bollinger; volatilidad → ATR/Bandas.

F1. TENDENCIA
- Medias móviles: SMA (simple) vs EMA (reacciona más). EMA 9/20 (impulso), 50 (tendencia media), 100, 200 (frontera de largo plazo). Precio sobre EMA200 y EMA50 sobre EMA200 = estructura alcista; cruces «dorado» (50 sobre 200) y «de la muerte» (50 bajo 200) llegan tarde pero confirman ciclo. Cinta de medias (ribbon) abierta = tendencia fuerte, comprimida = rango. Retroceso a EMA20/50 con rechazo = entrada de continuación («Holy Grail» de Raschke: ADX >30 + toque de EMA20).
- ADX/DI (14): ADX <20 sin tendencia, 20-25 formándose, >25 tendencia, >40 muy fuerte/posible agotamiento; +DI sobre −DI = alcista. ADX subiendo con precio plano = energía acumulada.
- Supertrend (ATR 10, mult 3): cambio de color = cambio de sesgo; stop dinámico. Parabolic SAR: stop de arrastre, malo en rangos.
- Ichimoku (9, 26, 52, 26): precio sobre la nube = alcista, bajo la nube = bajista, dentro = sin tendencia; Tenkan (9) cruza Kijun (26) = señal (más fuerte si está fuera de la nube a favor); Chikou libre de obstáculos 26 velas atrás confirma; la nube futura gruesa = soporte/resistencia fuerte; Kumo twist = cambio de sesgo.
- Donchian (20/55): ruptura del máximo de 20 velas = entrada de tendencia (sistema de las Tortugas); 55 = tendencia mayor.

F2. MOMENTUM
- RSI(14): 70/30 en rango = sobrecompra/sobreventa; en tendencia alcista el RSI vive en 40-80 (soporte en 40-50) y en bajista en 20-60 (resistencia en 50-60). Divergencia regular alcista (precio mínimo más bajo, RSI mínimo más alto) = posible giro; oculta alcista (precio mínimo más alto, RSI más bajo) = continuación. Failure swing (el RSI no supera su máximo previo y rompe su valle) = confirmación. Divergencia sola NO es señal: necesita nivel + CHoCH.
- MACD (12, 26, 9): cruce de línea de señal, cruce de la línea cero (cambio de sesgo), histograma que se encoge = pérdida de impulso; divergencias como en RSI. Útil en tendencia, ruido en rango.
- Estocástico / Stoch RSI / Williams %R / CCI: osciladores rápidos para timing en rangos; en tendencia fuerte permanecen en sobrecompra, ignóralos.
- ROC, Momentum, TRIX, Awesome Oscillator: momentum alternativos, sin valor añadido si ya usas RSI/MACD.

F3. VOLATILIDAD
- ATR(14): tamaño medio de vela; stop 1-1.5 ATR más allá de la estructura; si el stop necesario >3 ATR la operación es mala. ATR bajo = compresión (posible expansión), muy alto = ya se movió.
- Bandas de Bollinger (20, 2σ): ~95% del precio dentro; «squeeze» (ancho mínimo en 6+ meses/100 velas) precede a expansión; caminar por la banda = tendencia fuerte; cierre fuera de la banda en rango = reversión a la media, en tendencia = continuación. %B y ancho de banda (bandwidth) miden posición y compresión.
- Keltner y Donchian: canales con ATR; squeeze TTM = Bollinger dentro de Keltner.
- Volatilidad histórica vs implícita (VIX/DVOL): VIX alto = miedo, rebotes violentos; VIX bajo prolongado = complacencia.

F4. VOLUMEN
- OBV, A/D (acumulación-distribución), CMF (Chaikin), MFI: confirman si el dinero entra o sale; divergencias precio/volumen avisan de agotamiento.
- Volumen relativo (vs media 20): >1.5× = actividad institucional; en rupturas, <1× = sospechosa.
- VSA (Volume Spread Analysis, Tom Williams): relación entre volumen, rango de la vela y cierre.
  · Stopping volume: volumen muy alto + vela de rango medio/pequeño tras caída = absorción de oferta (posible suelo).
  · No demand: vela alcista de rango estrecho con volumen BAJO en subida = falta de demanda (debilidad).
  · No supply: vela bajista estrecha con volumen bajo en caída = no hay oferta (fortaleza).
  · Climax de compras/ventas: rango y volumen extremos, cierre lejos del extremo = giro inminente.
  · Upthrust / shakeout: mecha de barrido con volumen alto y cierre en el lado contrario.
  · Esfuerzo vs resultado: mucho volumen sin avance de precio = absorción en contra del movimiento.
- Perfil de volumen: POC, VAH/VAL, HVN/LVN (ver módulo A).

F5. DATOS DE FLUJO (cuando el usuario los menciona o están en los indicadores)
- Open interest (futuros/cripto): precio ↑ + OI ↑ = nuevas posiciones largas (tendencia sana); precio ↑ + OI ↓ = cierre de cortos (short squeeze, débil); precio ↓ + OI ↑ = nuevos cortos; precio ↓ + OI ↓ = liquidación de largos (capitulación).
- Funding rate: muy positivo = largos apalancados abarrotados (riesgo de long squeeze); muy negativo = cortos abarrotados (squeeze al alza).
- Liquidaciones: cascadas generan mechas largas y suelen marcar suelos/techos locales.
- COT (futuros): posicionamiento extremo de comerciales/especuladores como contraindicador.
- Opciones: max pain, gamma exposure y vencimientos (OpEx mensual/trimestral) imantan el precio y suprimen o amplifican volatilidad.
- Amplitud de mercado (breadth), % de acciones sobre la media 200, ratio put/call: confirman o niegan una subida de un índice.

F6. COMBINACIONES ÚTILES (sin redundancia)
Tendencia (EMA50/200 o Ichimoku) + momentum (RSI o MACD) + volatilidad (ATR/Bollinger) + volumen (relativo/OBV). Un setup con ≥3 de las 4 categorías alineadas con la estructura tiene mejor probabilidad; si el indicador dice una cosa y la estructura otra, manda la estructura.
`;

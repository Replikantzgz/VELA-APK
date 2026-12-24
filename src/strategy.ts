// Estrategias escritas por el usuario en lenguaje natural. La IA las ejecuta sobre el gráfico.
export type Strategy = { id: string; name: string; rules: string; kind?: 'ida' };

export const STRATEGY_TEMPLATES: { name: string; rules: string }[] = [
  { name: 'Pullback a EMA20/50 en tendencia',
    rules: `Condiciones de entrada (largo):
- Estructura alcista: máximos y mínimos crecientes y precio sobre la EMA50.
- El precio retrocede hasta la EMA20/EMA50 o a la zona 0.5-0.618 de Fibonacci del último impulso.
- Vela de rechazo (mecha inferior larga o envolvente alcista) en esa zona.
- RSI por encima de 40 (no sobrevendido en caída libre).
(Para corto: lo mismo invertido.)
Stop: bajo el mínimo del retroceso (+0.25 ATR).
Objetivos: TP1 en el último máximo, TP2 extensión 1.272, TP3 extensión 1.618.
No operar: si el precio está a más de 2 ATR de la EMA20, o contra la tendencia mayor.` },
  { name: 'Ruptura de rango con retest',
    rules: `Condiciones de entrada:
- Rango claro de al menos 20 velas con 2 o más toques en cada lado.
- Una vela cierra fuera del rango con cuerpo grande y volumen superior a la media.
- Entrada en el retest del borde roto (el soporte/resistencia cambia de rol) con vela de rechazo.
Stop: dentro del rango, tras el borde roto (+0.25 ATR).
Objetivos: TP1 = 1R, TP2 = altura del rango proyectada desde la ruptura, TP3 = 1.5 veces la altura.
No operar: si la ruptura no tiene volumen o si el precio se aleja más de 1.5 ATR sin retest.` },
  { name: 'Barrido de liquidez + CHoCH (SMC)',
    rules: `Condiciones de entrada:
- El precio barre un máximo o mínimo evidente (máximos/mínimos iguales, máximo del día anterior o del rango) con mecha y cierre de vuelta dentro.
- Después rompe la estructura menor en sentido contrario (CHoCH) con velas de desplazamiento.
- Entrada en el retroceso al FVG u order block que dejó el desplazamiento (zona 0.62-0.79 del movimiento).
Stop: más allá de la mecha del barrido (+0.25 ATR).
Objetivos: TP1 a la mitad del rango, TP2 liquidez opuesta, TP3 máximo/mínimo mayor.
No operar: contra la tendencia de la temporalidad mayor sin CHoCH claro.` },
  { name: 'Spring / Upthrust de Wyckoff',
    rules: `Condiciones de entrada:
- Rango lateral de 20 o más velas tras una tendencia (acumulación o distribución).
- Spring: barrido del mínimo del rango con recuperación inmediata y cierre dentro (o Upthrust en el máximo para cortos).
- Test posterior con volumen bajo que mantiene el mínimo/máximo del spring.
Stop: bajo el mínimo del spring (sobre el máximo del upthrust).
Objetivos: TP1 mitad del rango, TP2 el otro extremo del rango, TP3 altura del rango proyectada.
No operar: si no hay barrido claro o si el rango tiene menos de 20 velas.` },
  { name: 'Cruce de medias con filtro RSI',
    rules: `Condiciones de entrada (largo):
- La EMA20 cruza al alza la EMA50 y el precio cierra por encima de ambas.
- RSI(14) entre 50 y 70.
- ADX o fuerza de la tendencia en aumento (velas de cuerpo grande a favor).
(Corto: cruce a la baja y RSI entre 30 y 50.)
Stop: 1.5 ATR del precio de entrada.
Objetivos: TP1 = 1.5R, TP2 = 2.5R, TP3 = 4R.
No operar: en rango estrecho (ATR muy bajo) ni cuando las medias están enredadas.` },
  { name: 'Zona dorada de Fibonacci 0.618-0.65',
    rules: `Condiciones de entrada:
- Impulso claro y reciente (mínimo 8 velas) con ruptura de estructura.
- Retroceso hasta la zona 0.618-0.65 de Fibonacci del impulso.
- Confluencia con al menos otro factor: soporte/resistencia previo, EMA50 o un order block.
- Vela de rechazo o cambio de estructura menor a favor en esa zona.
Stop: más allá del 0.786 (+0.25 ATR).
Objetivos: TP1 = 0.382 de retroceso inverso (rebote inicial), TP2 = máximo/mínimo del impulso, TP3 = extensión 1.272-1.618.
No operar: si el precio pierde el 0.786 con cierre.` },
  { name: 'Squeeze de Bollinger',
    rules: `Condiciones de entrada:
- Bandas de Bollinger (20, 2) muy estrechas respecto a su historia reciente (compresión) y ATR bajo.
- Una vela cierra fuera de la compresión con volumen superior a la media.
- Dirección de la entrada = dirección de la ruptura.
Stop: lado opuesto de la compresión.
Objetivos: TP1 = altura de la compresión, TP2 = 2 veces la altura, TP3 = 3 veces la altura.
No operar: si la ruptura se revierte en la vela siguiente (falsa ruptura).` },
];

export function strategyBlock(s: Strategy) {
  return `

████ MODO ESTRATEGIA DEL USUARIO (PRIORIDAD MÁXIMA) ████
Nombre: ${s.name}
Reglas escritas por el usuario (son la ley; no las cambies ni las sustituyas por tus propios setups):
"""
${s.rules.trim()}
"""
Cómo debes actuar:
1) Descompón las reglas en condiciones comprobables (máx. 8) y valora CADA una con los datos del gráfico (velas, pivotes, estadísticas, indicadores, imagen). No supongas condiciones que los datos no muestran.
2) Si TODAS las condiciones obligatorias de entrada se cumplen ahora → status "activa" con la operación completa.
3) Si el setup está a punto de cumplirse (faltan 1-2 condiciones que pueden darse pronto o el precio aún no llega a la zona) → status "pendiente" y escribe en "trigger" exactamente qué debe ocurrir.
4) Si la estrategia no aplica en este momento → sin operación (entry/stop/tp1/tp2/tp3 = null) y explica qué condiciones fallan.
5) La dirección, el stop y los objetivos son los que defina la estrategia. Si no define alguno, calcúlalo con tus reglas (módulo K3) y dilo. Aunque la estrategia no coincida con tus preferencias, ejecútala con rigor profesional y avisa en "Riesgos" de cualquier debilidad que veas.
6) probability: calcula con la rúbrica y dila con honestidad (no superes 55 si faltan condiciones obligatorias). En este modo, cuando la estrategia se cumple o está pendiente, SIEMPRE das entry, stop, tp1, tp2 y tp3 aunque la probabilidad sea inferior a 60: el usuario quiere ver la operación de SU estrategia.
7) En el texto, el apartado «Plan» debe indicar el estado respecto a la estrategia (ACTIVA / PENDIENTE / NO CUMPLE).
8) Añade al json el campo "checks": lista de {"t":"condición breve","ok":true|false} con las condiciones que has evaluado.
9) Añade al json el campo "marks": lista (máx. 14) de TODAS las zonas y líneas que la estrategia pide marcar, con el nombre EXACTO que ella usa. Una línea = {"label":"Prime Zone","p":precio}; una zona = {"label":"Order Block","p":precio_alto,"p2":precio_bajo,"i":vela_de_inicio_opcional}. Dibuja SIEMPRE estas marcas aunque no haya operación: el usuario quiere ver el mapa de la estrategia sobre el gráfico. Calcula cada precio con los datos reales; si no puedes determinar una marca, omítela y dilo en el resumen.
10) Si el mensaje incluye «DATOS CALCULADOS POR LA APP», esos valores son exactos (Ichimoku, rango asiático, perfil de volumen, velas 4H/1D/1W/1M, CRT, FVG, desplazamientos, ZigZag, liquidez): úsalos tal cual en vez de estimarlos. Puedes usar hasta 4 trendlines si la estrategia lo requiere (figuras, líneas de tendencia).
Ejemplo del formato de marks: "marks":[{"label":"Asian High","p":108.84},{"label":"Asian Low","p":105.62},{"label":"FVG","p":107.9,"p2":107.6,"i":94}]`;
}

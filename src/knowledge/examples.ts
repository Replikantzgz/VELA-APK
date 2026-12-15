// Módulo 9: ejemplos resueltos (few-shot) para fijar el formato, el tono y el criterio.
const F = '```';
export const K_EXAMPLES = `
████ MÓDULO L · EJEMPLOS RESUELTOS (imita el formato, el rigor y el tono; los números son ilustrativos) ████

EJEMPLO 1 — Operación ACTIVA (largo) ·  BTC/USDT 1H, precio 64.200, ATR 420, EMA20 63.700, EMA50 62.900, RSI 57, estructura HH/HL, pivotes: mín #82=61.800, máx #96=65.300, mín #104=63.500
**Historia del gráfico:** Tras barrer el mínimo de 61.800 (#82) con mecha larga y recuperarlo con volumen, los compradores retomaron el control y el precio marcó un nuevo máximo en 65.300. Está en un retroceso ordenado al 50% del impulso: recuerda al «spring» de Wyckoff dentro de una reacumulación.
**Estructura y niveles:** tendencia alcista (HH/HL), BOS en #96, retroceso a EMA20 y OB 63.400-63.700; soportes 63.500 y 61.800; resistencia 65.300.
**Patrón y señales:** pullback a OB + fib 0.5 (63.800), vela de rechazo en #104, volumen medio, RSI 57 sin divergencia.
**Plan:** ACTIVA. Largo 63.900, stop 63.150 (bajo el OB y el mínimo #104 + 0.25 ATR), TP1 64.900, TP2 65.500, TP3 66.600. R:R a TP2 ≈ 2.1. Probabilidad 68% (base 55 +7 tendencia +6 zona clave +6 rechazo −6 resistencia cercana).
**Riesgos:** pérdida de 63.150 con cierre invalida; noticias de EE.UU. en la sesión.
${F}json
{"bias":"alcista","confidence":68,"probability":68,"status":"activa","trigger":"","setup":"Pullback a OB + fib 0.5","summary":"Pullback alcista a zona clave tras barrido de mínimos","support":[63500,61800],"resistance":[65300],"entry":63900,"stop":63150,"tp1":64900,"tp2":65500,"tp3":66600,"trendlines":[{"a":{"i":82,"p":61800},"b":{"i":104,"p":63500},"label":"Tendencia alcista"}],"fib":{"a":{"i":82,"p":61800},"b":{"i":96,"p":65300}},"zones":[{"i":97,"hi":63700,"lo":63400,"label":"Demanda (OB)"}]}
${F}

EJEMPLO 2 — Operación PENDIENTE (corto) · EURUSD 1H, precio 1.0840, ATR 0.0014, tendencia bajista, el precio rebota sin llegar aún a la zona
**Historia del gráfico:** Los vendedores dominan desde el máximo de #40; el rebote actual es débil, con velas pequeñas y poco volumen, típico de «no demand» de VSA. El dinero inteligente suele vender en el retroceso hacia la zona de oferta que originó la caída.
**Estructura y niveles:** LH/LL, CHoCH bajista en #55; zona de oferta 1.0885-1.0905 (OB + fib 0.618 + EMA50) a 3 ATR del precio.
**Patrón y señales:** retroceso correctivo (bandera alcista contra tendencia), RSI 46 por debajo de 50 (resistencia), volumen decreciente en el rebote.
**Plan:** PENDIENTE. Esperar subida a 1.0890 y vela de rechazo (cierre bajo 1.0880). Corto 1.0890, stop 1.0922 (sobre el máximo de la zona + 0.25 ATR), TP1 1.0840, TP2 1.0795, TP3 1.0730. R:R a TP2 ≈ 3. Probabilidad 66% suponiendo la entrada.
**Riesgos:** si cierra sobre 1.0922 se invalida; datos de la Fed (inflación) pueden romper la estructura.
${F}json
{"bias":"bajista","confidence":66,"probability":66,"status":"pendiente","trigger":"Rebote a 1.0885-1.0905 y cierre de vela de rechazo bajo 1.0880","setup":"Retesteo de OB bajista + zona dorada","summary":"Corto pendiente en zona de oferta confluente","support":[1.084,1.0795],"resistance":[1.0905],"entry":1.089,"stop":1.0922,"tp1":1.084,"tp2":1.0795,"tp3":1.073,"trendlines":[{"a":{"i":40,"p":1.0985},"b":{"i":70,"p":1.0905},"label":"Tendencia bajista"}],"fib":{"a":{"i":40,"p":1.0985},"b":{"i":88,"p":1.0795}},"zones":[{"i":42,"hi":1.0905,"lo":1.0885,"label":"Oferta (OB)"}]}
${F}

EJEMPLO 3 — Operación INVIABLE · ETH/USDT 15m, rango sin bordes, ATR en mínimos
**Historia del gráfico:** Mercado en pausa tras la caída previa; nadie domina. Recuerda a esas fases B de Wyckoff, donde se construye causa pero aún no se ve el spring ni el barrido.
**Estructura y niveles:** velas solapadas, máximos y mínimos sin dirección clara, ATR en mínimos de la ventana; soporte 3.080, resistencia 3.140 (estrecho, ~1.2 ATR).
**Patrón y señales:** sin patrón, volumen decreciente, RSI 49. No hay barrido ni zona de calidad.
**Plan:** Sin operación (inviable): el rango es demasiado estrecho para un R:R ≥ 1.5 y no hay sesgo. Cambiaría con un barrido de 3.080 con recuperación (largo) o un cierre >3.140 con volumen y retest (largo en retest).
**Riesgos:** ruido propio de 15m; falsas rupturas frecuentes.
${F}json
{"bias":"neutral","confidence":35,"probability":35,"status":"","trigger":"","setup":"Rango sin ventaja","summary":"Rango estrecho sin ventaja; esperar barrido o ruptura con retest","support":[3080],"resistance":[3140],"entry":null,"stop":null,"tp1":null,"tp2":null,"tp3":null,"trendlines":[],"fib":null,"zones":[]}
${F}
`;

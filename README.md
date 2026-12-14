# Vela — plataforma de gráficos y trading (Expo)

## Arrancar en el móvil
1. En el Mac: `npm install` y después `npx expo start`
2. Abre **Expo Go** en el móvil y escanea el QR.

## Datos
- **Cripto (Binance):** en tiempo real, sin clave.
- **Acciones, índices (ETF), forex, oro y petróleo (Twelve Data):** pega tu API key gratuita en Ajustes. El plan gratis permite 8 peticiones por minuto, así que se actualiza cada 20 s en el gráfico y cada 60 s o más en la lista.

## Actualizaciones
Al abrir la app comprueba si hay versión nueva y muestra un aviso azul arriba. Configúralo en **Ajustes → Actualizaciones** con una de estas dos opciones:
- `usuario/repositorio` de GitHub: usa la última *release* (el tag es la versión, p. ej. `v1.2.0`).
- La URL de un `version.json` como el de `version.example.json`.

## Tiempo real
- **Cripto:** WebSocket de Binance, vela viva al instante.
- **Acciones, forex, oro:** WebSocket de Twelve Data (tick a tick). El plan gratuito solo deja unos símbolos de prueba (máx. 8); si el símbolo no llega por WebSocket, la app consulta cada 20 s como respaldo. Para tick a tick en todo hace falta plan de pago de Twelve Data.
- El indicador **EN VIVO** de la cabecera se apaga si pasan más de 15 s sin datos.

## Qué incluye
- Gráfico en vivo con 11 temporalidades (de 1m a 1M), zoom y desplazamiento, panes redimensionables y leyenda OHLC.
- 8 tipos de gráfico: velas, velas huecas, Heikin Ashi, barras, línea, línea escalonada, área y línea base.
- 24 indicadores: Volumen, SMA 20/50/200, EMA 9/21/50/200, Bollinger, VWAP, Supertrend, Ichimoku, Donchian, Keltner, SAR parabólico, RSI, MACD, Estocástico, ATR, OBV, ADX/DMI, CCI, Williams %R y MFI.
- Escala normal, logarítmica o porcentaje; cuadrícula opcional; cuenta atrás de la vela; historial que se carga solo al desplazarte a la izquierda; color de los dibujos.
- Dibujo: tendencia, rayo, línea extendida, horizontal, rayo horizontal, vertical, rectángulo, Fibonacci, medir, posición larga/corta (R:R), imán, deshacer y borrar. Se guardan por símbolo.
- Buscador de símbolos con categorías, y lista de seguimiento en vivo que se puede ordenar.
- Alertas de precio por cruce, visibles en el gráfico, con vibración.
- Paper trading: cuenta demo de 100.000 $, posiciones largas y cortas, P&L en vivo e historial.

## Pendiente (v2)
Alertas con la app cerrada (push con servidor), screener, varios gráficos a la vez, comparar símbolos, editor de scripts tipo Pine, backtesting, calendario económico, noticias y sincronización en la nube.

`npm run gen:lwc` regenera `src/lwc.ts` si actualizas lightweight-charts.


## v1.2.0
- 55 indicadores con parámetros editables (overlays y paneles) + editor de indicadores propios en JS (plantillas, test, backtest con SL/TP/comisión, señales con aviso).
- Replay, comparar símbolos, herramientas flecha/texto, escala log/%, historial infinito, cuenta atrás de vela.
- Pestaña Mercado: mapa de calor top 60 Binance, Miedo/Codicia, screener (RSI, cruce EMA, volumen x2).
- IA: tu propia API key (Anthropic, OpenAI, Gemini o compatible). Analiza el gráfico (imagen + datos), dibuja niveles, análisis automático al cerrar vela, genera indicadores.

## v1.3.0
- Mercado: fuerza relativa vs BTC/ETH y noticias cripto.
- Scripts: compartir e importar entre usuarios.

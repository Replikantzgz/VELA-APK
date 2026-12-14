import LWC from './lwc';
import { LIB_JS } from './chart/lib';
import { BUILTINS_JS } from './chart/builtins';
import { ENGINE_JS } from './chart/engine';

export const chartHtml = `<!DOCTYPE html><html><head>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<style>
html,body{margin:0;height:100%;background:#0f1117;overflow:hidden;font-family:-apple-system,Roboto,sans-serif;-webkit-user-select:none;user-select:none}
#chart{position:absolute;inset:0}
#draw{position:absolute;left:0;top:0;pointer-events:none;z-index:5;touch-action:none}
#legend{position:absolute;left:8px;top:6px;right:70px;z-index:6;color:#d1d4dc;font-size:11px;line-height:16px;pointer-events:none;text-shadow:0 0 3px #0f1117}
#legend span{color:#787b86;margin-right:2px}#legend i{font-style:normal;margin-right:6px}
#cd{position:absolute;right:68px;bottom:30px;z-index:6;background:#2a2e39cc;color:#d1d4dc;font-size:10px;padding:2px 5px;border-radius:3px;pointer-events:none;display:none}
#load{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#787b86;font-size:13px;z-index:10;background:#0f1117;text-align:center;padding:20px}
</style></head><body>
<div id="chart"></div><canvas id="draw"></canvas><div id="legend"></div><div id="cd"></div><div id="load">Cargando…</div>
<script>${LWC}</script>
<script>${LIB_JS}</script>
<script>${BUILTINS_JS}</script>
<script>${ENGINE_JS}</script>
</body></html>`;

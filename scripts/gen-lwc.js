// Embebe lightweight-charts (Apache-2.0) para que el gráfico funcione sin CDN
const fs = require('fs');
const js = fs.readFileSync(__dirname + '/../node_modules/lightweight-charts/dist/lightweight-charts.standalone.production.js', 'utf8')
  .replace(/<\/script>/g, '<\\/script>');
fs.writeFileSync(__dirname + '/../src/lwc.ts', '/* eslint-disable */\n// Generado por scripts/gen-lwc.js — no editar\nexport default ' + JSON.stringify(js) + ';\n');

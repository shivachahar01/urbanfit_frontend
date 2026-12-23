const fs = require('fs');
const path = require('path');

const backendUrl = (process.env.BACKEND_URL || '').trim().replace(/\/+$/, '');
if (!backendUrl) {
  throw new Error(
    'BACKEND_URL is required. Set it to the deployed Express backend origin, for example https://api.example.com.'
  );
}

const apiBase = backendUrl.endsWith('/api')
  ? backendUrl
  : `${backendUrl}/api`;
const configPath = path.join(
  __dirname,
  '..',
  'frontend',
  'js',
  'runtime-config.js'
);

fs.writeFileSync(
  configPath,
  `window.URBANFIT_API_BASE = ${JSON.stringify(apiBase)};\n`,
  'utf8'
);

console.log(`UrbanFit API configured at ${apiBase}`);

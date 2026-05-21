const http = require('node:http');
const https = require('node:https');
const fs = require('node:fs');
const path = require('node:path');
const { URL } = require('node:url');

const rootDir = __dirname;
const port = Number(process.env.PORT || 3001);

function readConfigValue(keyName) {
  try {
    const configText = fs.readFileSync(path.join(rootDir, 'config.js'), 'utf8');
    const match = configText.match(new RegExp(`${keyName}:\s*['"]([^'"]*)['"]`));
    return (match?.[1] || '').trim();
  } catch {
    return '';
  }
}

function readOpenAiKey() {
  return readConfigValue('openAiApiKey');
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

function sendText(res, statusCode, text, contentType = 'text/plain; charset=utf-8') {
  res.writeHead(statusCode, { 'Content-Type': contentType });
  res.end(text);
}

function contentTypeFor(filePath) {
  if (filePath.endsWith('.html')) return 'text/html; charset=utf-8';
  if (filePath.endsWith('.css')) return 'text/css; charset=utf-8';
  if (filePath.endsWith('.js')) return 'application/javascript; charset=utf-8';
  if (filePath.endsWith('.json')) return 'application/json; charset=utf-8';
  if (filePath.endsWith('.svg')) return 'image/svg+xml';
  if (filePath.endsWith('.png')) return 'image/png';
  if (filePath.endsWith('.jpg') || filePath.endsWith('.jpeg')) return 'image/jpeg';
  if (filePath.endsWith('.ico')) return 'image/x-icon';
  return 'application/octet-stream';
}

function safePath(requestPath) {
  const normalized = path.normalize(decodeURIComponent(requestPath)).replace(/^([/\\])+/, '');
  if (normalized.includes('..')) return null;
  return path.join(rootDir, normalized);
}

function requestBinary(targetUrl, options) {
  return new Promise((resolve, reject) => {
    const target = new URL(targetUrl);
    const transport = target.protocol === 'https:' ? https : http;
    const request = transport.request({
      hostname: target.hostname,
      port: target.port || (target.protocol === 'https:' ? 443 : 80),
      path: `${target.pathname}${target.search}`,
      method: options.method || 'GET',
      headers: options.headers || {}
    }, (response) => {
      if ((response.statusCode || 0) >= 400) {
        const chunks = [];
        response.on('data', (chunk) => chunks.push(chunk));
        response.on('end', () => {
          reject(new Error(Buffer.concat(chunks).toString('utf8') || `HTTP ${response.statusCode}`));
        });
        return;
      }
      const chunks = [];
      response.on('data', (chunk) => chunks.push(chunk));
      response.on('end', () => {
        resolve(Buffer.concat(chunks));
      });
    });
    request.on('error', reject);
    request.end();
  });
}

async function generateImage(prompt) {
  const openAiKey = readOpenAiKey();
  if (openAiKey) {
    try {
      const response = await fetch('https://api.openai.com/v1/images/generations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${openAiKey}`
        },
        body: JSON.stringify({
          model: 'gpt-image-1',
          prompt,
          size: '1024x1024',
          response_format: 'b64_json'
        })
      });

      if (response.ok) {
        const data = await response.json();
        const item = data?.data?.[0] || {};
        if (item.b64_json) {
          return Buffer.from(item.b64_json, 'base64');
        }
        if (item.url) {
          return requestBinary(item.url, { method: 'GET' });
        }
      }
    } catch {
      // Fall back to Pollinations below.
    }
  }

  const encodedPrompt = encodeURIComponent(prompt || 'abstract image');
  const imageUrl = `https://image.pollinations.ai/prompt/${encodedPrompt}?model=flux&width=1024&height=1024&seed=0&enhance=false`;
  return requestBinary(imageUrl, { method: 'GET' });
}

const server = http.createServer(async (req, res) => {
  try {
    const requestUrl = new URL(req.url || '/', `http://${req.headers.host}`);

    if (req.method === 'POST' && requestUrl.pathname === '/api/image') {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const rawBody = Buffer.concat(chunks).toString('utf8').trim();
      let body = {};
      if (rawBody) {
        try {
          body = JSON.parse(rawBody);
        } catch {
          const match = rawBody.match(/prompt\s*[:=]\s*["']?([^"'}]+)["']?/i);
          body = { prompt: match?.[1] || rawBody };
        }
      }
      const prompt = String(body.prompt || '').trim();
      if (!prompt) {
        sendJson(res, 400, { error: 'prompt is required' });
        return;
      }

      const image = await generateImage(prompt);
      res.writeHead(200, {
        'Content-Type': 'image/png',
        'Cache-Control': 'no-store'
      });
      res.end(image);
      return;
    }

    if (requestUrl.pathname === '/favicon.ico') {
      res.writeHead(204);
      res.end();
      return;
    }

    const relativePath = requestUrl.pathname === '/' ? '/index.html' : requestUrl.pathname;
    const filePath = safePath(relativePath);
    if (!filePath || !fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
      sendText(res, 404, 'Not found');
      return;
    }

    res.writeHead(200, { 'Content-Type': contentTypeFor(filePath) });
    fs.createReadStream(filePath).pipe(res);
  } catch (error) {
    sendJson(res, 500, { error: error.message });
  }
});

server.listen(port, () => {
  console.log(`ShahdGPT server running at http://127.0.0.1:${port}`);
});
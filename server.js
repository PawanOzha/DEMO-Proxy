const express = require('express');
const os = require('os');

const app = express();

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';
const APP_NAME = process.env.APP_NAME || 'Office Network Test';
const STARTED_AT = new Date();

app.disable('x-powered-by');
app.set('trust proxy', false);

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function normalizeIp(ip) {
  if (!ip) return 'Unknown';

  if (ip.startsWith('::ffff:')) {
    return ip.slice(7);
  }

  const zoneIndex = ip.indexOf('%');
  if (zoneIndex !== -1) {
    return ip.slice(0, zoneIndex);
  }

  return ip;
}

function getLanAddresses() {
  const nets = os.networkInterfaces();
  const results = [];

  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.internal) continue;
      if (net.family !== 'IPv4') continue;

      results.push({
        name,
        address: net.address,
      });
    }
  }

  return results;
}

function formatUptime(ms) {
  const totalSec = Math.floor(ms / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;

  return `${days}d ${hours}h ${minutes}m ${seconds}s`;
}

function renderPage({ clientIp, host, method, path }) {
  const lanAddresses = getLanAddresses();
  const serverTime = new Date().toLocaleString();
  const uptime = formatUptime(Date.now() - STARTED_AT.getTime());

  const addressList = lanAddresses.length
    ? lanAddresses.map((item) => `
        <div class="item">
          <div class="label">LAN Address</div>
          <div class="value">${escapeHtml(item.address)} <span class="muted">(${escapeHtml(item.name)})</span></div>
        </div>
      `).join('')
    : `
      <div class="item full">
        <div class="label">LAN Address</div>
        <div class="value">No external IPv4 address detected on this machine.</div>
      </div>
    `;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(APP_NAME)}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: Arial, Helvetica, sans-serif;
      background: #f5f7fb;
      color: #1f2937;
    }
    .wrap {
      max-width: 960px;
      margin: 40px auto;
      padding: 0 20px;
    }
    .card {
      background: #ffffff;
      border: 1px solid #e5e7eb;
      border-radius: 16px;
      padding: 32px;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.06);
    }
    .badge {
      display: inline-block;
      margin-bottom: 16px;
      padding: 8px 14px;
      border-radius: 999px;
      background: #e8f7ee;
      color: #166534;
      border: 1px solid #bbf7d0;
      font-size: 13px;
      font-weight: 700;
    }
    h1 {
      margin: 0 0 10px;
      font-size: 34px;
      color: #111827;
    }
    p {
      margin: 0;
      color: #4b5563;
      line-height: 1.6;
      font-size: 16px;
    }
    .grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
      margin-top: 28px;
    }
    .item {
      background: #f9fafb;
      border: 1px solid #e5e7eb;
      border-radius: 12px;
      padding: 16px;
    }
    .item.full {
      grid-column: 1 / -1;
    }
    .label {
      font-size: 12px;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: #6b7280;
      margin-bottom: 8px;
    }
    .value {
      font-size: 16px;
      font-weight: 600;
      color: #111827;
      word-break: break-word;
    }
    .muted {
      color: #6b7280;
      font-weight: 500;
    }
    .footer {
      margin-top: 20px;
      color: #6b7280;
      font-size: 14px;
    }
    code {
      background: #f3f4f6;
      border: 1px solid #e5e7eb;
      border-radius: 6px;
      padding: 2px 6px;
    }
    @media (max-width: 700px) {
      .grid { grid-template-columns: 1fr; }
      h1 { font-size: 28px; }
      .card { padding: 22px; }
    }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="card">
      <div class="badge">Server Reachable</div>
      <h1>${escapeHtml(APP_NAME)}</h1>
      <p>
        This server is running on the local office network.
        Any device on the same network should be able to open this page using the host machine LAN IP and port <strong>${escapeHtml(PORT)}</strong>.
      </p>

      <div class="grid">
        <div class="item">
          <div class="label">Client IP</div>
          <div class="value">${escapeHtml(clientIp)}</div>
        </div>

        <div class="item">
          <div class="label">Request Host</div>
          <div class="value">${escapeHtml(host)}</div>
        </div>

        <div class="item">
          <div class="label">Method</div>
          <div class="value">${escapeHtml(method)}</div>
        </div>

        <div class="item">
          <div class="label">Path</div>
          <div class="value">${escapeHtml(path)}</div>
        </div>

        <div class="item">
          <div class="label">Server Time</div>
          <div class="value">${escapeHtml(serverTime)}</div>
        </div>

        <div class="item">
          <div class="label">Uptime</div>
          <div class="value">${escapeHtml(uptime)}</div>
        </div>

        ${addressList}

        <div class="item full">
          <div class="label">How To Open</div>
          <div class="value">
            From another office device, open:
            <br />
            <code>http://SERVER-LAN-IP:${escapeHtml(PORT)}</code>
          </div>
        </div>
      </div>

      <div class="footer">
        Debug JSON: <code>/debug</code> &nbsp;|&nbsp; Health check: <code>/health</code>
      </div>
    </div>
  </div>
</body>
</html>`;
}

/* basic security + no-cache for test page */
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Cache-Control', 'no-store');

  const now = new Date().toISOString();
  const clientIp = normalizeIp(req.socket.remoteAddress || req.ip);
  console.log(`[${now}] ${req.method} ${req.originalUrl} <- ${clientIp}`);

  next();
});

app.get('/health', (req, res) => {
  res.status(200).json({
    ok: true,
    app: APP_NAME,
    uptimeSeconds: Math.floor((Date.now() - STARTED_AT.getTime()) / 1000),
    startedAt: STARTED_AT.toISOString(),
  });
});

app.get('/debug', (req, res) => {
  res.status(200).json({
    app: APP_NAME,
    port: PORT,
    host: HOST,
    clientIp: normalizeIp(req.socket.remoteAddress || req.ip),
    req_ip: req.ip,
    socket_remoteAddress: req.socket.remoteAddress,
    headers: {
      host: req.headers.host || null,
      userAgent: req.headers['user-agent'] || null,
      xForwardedFor: req.headers['x-forwarded-for'] || null,
      xRealIp: req.headers['x-real-ip'] || null,
    },
    lanAddresses: getLanAddresses(),
    startedAt: STARTED_AT.toISOString(),
  });
});

app.get('/', (req, res) => {
  res
    .status(200)
    .type('html')
    .send(
      renderPage({
        clientIp: normalizeIp(req.socket.remoteAddress || req.ip),
        host: req.headers.host || 'Unknown',
        method: req.method,
        path: req.originalUrl,
      })
    );
});

app.use((req, res) => {
  res.status(404).type('html').send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Not Found</title>
  <style>
    body {
      font-family: Arial, sans-serif;
      background: #f5f7fb;
      color: #1f2937;
      display: grid;
      place-items: center;
      min-height: 100vh;
      margin: 0;
    }
    .box {
      background: white;
      border: 1px solid #e5e7eb;
      border-radius: 14px;
      padding: 24px;
      width: min(520px, 92vw);
      box-shadow: 0 10px 30px rgba(0,0,0,.05);
    }
    h1 { margin-top: 0; }
    a { color: #2563eb; text-decoration: none; }
  </style>
</head>
<body>
  <div class="box">
    <h1>404</h1>
    <p>Page not found.</p>
    <p><a href="/">Go back home</a></p>
  </div>
</body>
</html>`);
});

app.listen(PORT, HOST, () => {
  const lanAddresses = getLanAddresses();
  console.log(`\n${APP_NAME} running`);
  console.log(`Local:   http://localhost:${PORT}`);

  if (lanAddresses.length) {
    for (const item of lanAddresses) {
      console.log(`Network: http://${item.address}:${PORT} (${item.name})`);
    }
  } else {
    console.log('No LAN IPv4 address found.');
  }

  console.log('');
});
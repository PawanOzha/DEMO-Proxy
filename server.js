const express = require('express');

const app = express();
const PORT = process.env.PORT || 3000;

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

function renderPage({ ip, method, path, host }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Office Network Test</title>
  <style>
    * {
      box-sizing: border-box;
    }

    body {
      margin: 0;
      font-family: Arial, sans-serif;
      background: #f7f8fb;
      color: #1f2937;
    }

    .wrap {
      max-width: 900px;
      margin: 48px auto;
      padding: 0 20px;
    }

    .card {
      background: #ffffff;
      border: 1px solid #e5e7eb;
      border-radius: 16px;
      padding: 32px;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.06);
    }

    .badge {
      display: inline-block;
      background: #e8f7ee;
      color: #166534;
      border: 1px solid #bbf7d0;
      border-radius: 999px;
      padding: 8px 14px;
      font-size: 13px;
      font-weight: 700;
      margin-bottom: 18px;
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

    .footer {
      margin-top: 18px;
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
      .grid {
        grid-template-columns: 1fr;
      }

      h1 {
        font-size: 28px;
      }

      .card {
        padding: 22px;
      }
    }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="card">
      <div class="badge">Server Reachable</div>
      <h1>Office Network Test Page</h1>
      <p>
        This page confirms the server is reachable from your current network.
        Open it from different networks in the building and compare the shown client IP.
      </p>

      <div class="grid">
        <div class="item">
          <div class="label">Client IP</div>
          <div class="value">${escapeHtml(ip)}</div>
        </div>

        <div class="item">
          <div class="label">Host</div>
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

        <div class="item full">
          <div class="label">Status</div>
          <div class="value">This server is live and accessible from this network.</div>
        </div>
      </div>

      <div class="footer">
        Debug JSON available at <code>/debug-ip</code>
      </div>
    </div>
  </div>
</body>
</html>`;
}

app.get('/', (req, res) => {
  const ip = normalizeIp(req.socket.remoteAddress || req.ip);

  res.status(200).send(
    renderPage({
      ip,
      method: req.method,
      path: req.originalUrl,
      host: req.headers.host || 'Unknown',
    })
  );
});

app.get('/debug-ip', (req, res) => {
  res.json({
    clientIp: normalizeIp(req.socket.remoteAddress || req.ip),
    req_ip: req.ip,
    socket_remoteAddress: req.socket.remoteAddress,
    host: req.headers.host || null,
    x_forwarded_for: req.headers['x-forwarded-for'] || null,
    x_real_ip: req.headers['x-real-ip'] || null,
  });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
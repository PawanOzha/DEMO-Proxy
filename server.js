const express = require('express');
const ipaddr = require('ipaddr.js');

const app = express();
const PORT = 3000;

/*
  DEMO ONLY:
  - false  => use direct socket IP
  - true   => trust reverse proxy and X-Forwarded-For
*/
app.set('trust proxy', true);

// ---------- helpers ----------
function normalizeIp(ip) {
  if (!ip) return null;

  // Express / Node may give IPv4-mapped IPv6 like ::ffff:10.60.60.2
  if (ip.startsWith('::ffff:')) {
    return ip.substring(7);
  }

  // strip zone id if present: fe80::1%lo0
  const zoneIndex = ip.indexOf('%');
  if (zoneIndex !== -1) {
    ip = ip.substring(0, zoneIndex);
  }

  return ip;
}

function parseIp(ip) {
  const normalized = normalizeIp(ip);
  if (!normalized || !ipaddr.isValid(normalized)) return null;
  return ipaddr.parse(normalized);
}

function ipv4ToBigInt(addr) {
  const octets = addr.toByteArray();
  let n = 0n;
  for (const b of octets) n = (n << 8n) + BigInt(b);
  return n;
}

function ipv6ToBigInt(addr) {
  const bytes = addr.toByteArray();
  let n = 0n;
  for (const b of bytes) n = (n << 8n) + BigInt(b);
  return n;
}

function ipToBigInt(addr) {
  if (addr.kind() === 'ipv4') return ipv4ToBigInt(addr);
  if (addr.kind() === 'ipv6') return ipv6ToBigInt(addr);
  throw new Error('Unsupported IP kind');
}

function inRange(ip, start, end) {
  const ipAddr = parseIp(ip);
  const startAddr = parseIp(start);
  const endAddr = parseIp(end);

  if (!ipAddr || !startAddr || !endAddr) return false;
  if (ipAddr.kind() !== startAddr.kind() || ipAddr.kind() !== endAddr.kind()) return false;

  const ipNum = ipToBigInt(ipAddr);
  const startNum = ipToBigInt(startAddr);
  const endNum = ipToBigInt(endAddr);

  return ipNum >= startNum && ipNum <= endNum;
}

// ---------- your allow ranges ----------
const ALLOWED_RANGES = [
  // IPv4
  ['10.60.60.2', '10.60.60.254'],
  ['10.110.110.20', '10.110.110.254'],
  ['10.85.85.2', '10.85.85.250'],
  ['10.65.65.100', '10.65.65.200'],
  ['10.20.20.10', '10.20.20.250'],
  ['10.25.25.100', '10.25.25.253'],
  ['10.30.30.10', '10.30.30.250'],
  ['10.35.35.100', '10.35.35.249'],
  ['10.40.40.35', '10.40.40.252'],
  ['10.50.50.2', '10.50.50.250'],

  // IPv6
  ['2403:3800:3197:200::2', '2403:3800:3197:200::ff:ffff'],
  ['2403:3800:3197:201::2', '2403:3800:3197:201::ffff'],
  ['2403:3800:3197:206::2', '2403:3800:3197:206::ffff'],
  ['2403:3800:3197:205::2', '2403:3800:3197:205::ffff'],
  ['2403:3800:3197:203::2', '2403:3800:3197:203::ffff'],
  ['2403:3800:3197:207::2', '2403:3800:3197:207::ffff'],
];

function isAllowed(ip) {
  return ALLOWED_RANGES.some(([start, end]) => inRange(ip, start, end));
}

// ---------- middleware ----------
app.use((req, res, next) => {
  const clientIp = normalizeIp(req.ip || req.socket.remoteAddress || '');

  if (!clientIp) {
    return res.status(403).json({
      allowed: false,
      reason: 'IP not found',
    });
  }

  const allowed = isAllowed(clientIp);

  console.log(`[${new Date().toISOString()}] ${clientIp} -> ${allowed ? 'ALLOW' : 'DENY'}`);

  if (!allowed) {
    return res.status(403).json({
      allowed: false,
      ip: clientIp,
      reason: 'IP not in allowlist',
    });
  }

  req.clientIp = clientIp;
  next();
});

// ---------- routes ----------
app.get('/', (req, res) => {
  res.json({
    ok: true,
    message: 'Allowed',
    ip: req.clientIp,
  });
});

app.get('/debug-ip', (req, res) => {
  res.json({
    req_ip: req.ip,
    socket_remoteAddress: req.socket.remoteAddress,
    x_forwarded_for: req.headers['x-forwarded-for'] || null,
    trust_proxy: app.get('trust proxy'),
  });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
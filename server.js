const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data', 'messages.json');
fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });

app.disable('x-powered-by');
app.use(express.json({ limit: '20kb' }));
app.use(express.static(path.join(__dirname, 'public')));

// very small in-memory rate limit: 5 submissions / 10 min / IP
const hits = new Map();
function rateLimited(ip) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter(t => now - t < 10 * 60 * 1000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > 5;
}

function clean(v, max) {
  return String(v == null ? '' : v).trim().slice(0, max);
}

app.post('/api/contact', (req, res) => {
  if (rateLimited(req.ip)) {
    return res.status(429).json({ ok: false, error: 'Too many messages. Please try again in a few minutes.' });
  }
  const { name, phone, email, company, message, website } = req.body || {};
  if (website) return res.json({ ok: true }); // honeypot

  const entry = {
    name: clean(name, 120),
    phone: clean(phone, 40),
    email: clean(email, 160),
    company: clean(company, 160),
    message: clean(message, 4000),
    receivedAt: new Date().toISOString()
  };

  const errors = {};
  if (!entry.name) errors.name = 'Enter your full name.';
  if (!/^[+()\d\s-]{6,}$/.test(entry.phone)) errors.phone = 'Enter a valid phone number.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(entry.email)) errors.email = 'Enter a valid email address.';
  if (Object.keys(errors).length) return res.status(400).json({ ok: false, errors });

  let all = [];
  try { all = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')); } catch (_) {}
  all.push(entry);
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(all, null, 2));
  } catch (e) {
    return res.status(500).json({ ok: false, error: 'Could not save your message. Please email hello@navbard.com.' });
  }
  res.json({ ok: true });
});

app.use((req, res) => res.status(404).sendFile(path.join(__dirname, 'public', 'index.html')));

app.listen(PORT, () => console.log(`NavBard is running at http://localhost:${PORT}`));

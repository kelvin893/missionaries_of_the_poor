require('dotenv').config();

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const express = require('express');
const session = require('express-session');
const multer = require('multer');

const app = express();
const PORT = process.env.PORT || 3000;
const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, 'data');
const GALLERY_FILE = path.join(DATA_DIR, 'gallery.json');
const UPLOAD_DIR = path.join(ROOT, 'images', 'uploads');

const ADMIN_USERNAME = process.env.ADMIN_USERNAME || 'admin';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'changeme123';
const SESSION_SECRET = process.env.SESSION_SECRET || 'dev-only-change-in-production';

function ensureDirs() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  if (!fs.existsSync(GALLERY_FILE)) {
    fs.writeFileSync(GALLERY_FILE, JSON.stringify({ images: [] }, null, 2));
  }
}

function readGallery() {
  ensureDirs();
  const raw = fs.readFileSync(GALLERY_FILE, 'utf8');
  const data = JSON.parse(raw);
  if (!Array.isArray(data.images)) data.images = [];
  return data;
}

function writeGallery(data) {
  fs.writeFileSync(GALLERY_FILE, JSON.stringify(data, null, 2));
}

function requireAdmin(req, res, next) {
  if (req.session && req.session.isAdmin) return next();
  res.status(401).json({ error: 'Unauthorized' });
}

const storage = multer.diskStorage({
  destination: function (_req, _file, cb) {
    ensureDirs();
    cb(null, UPLOAD_DIR);
  },
  filename: function (_req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();
    const name = Date.now() + '-' + crypto.randomBytes(6).toString('hex') + ext;
    cb(null, name);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 8 * 1024 * 1024, files: 10 },
  fileFilter: function (_req, file, cb) {
    const allowed = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, allowed.includes(ext));
  }
});

ensureDirs();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(session({
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 8 * 60 * 60 * 1000
  }
}));

app.get('/api/auth/me', function (req, res) {
  res.json({ authenticated: !!(req.session && req.session.isAdmin) });
});

app.post('/api/auth/login', function (req, res) {
  const username = (req.body.username || '').trim();
  const password = req.body.password || '';

  if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
    req.session.isAdmin = true;
    return res.json({ ok: true });
  }

  res.status(401).json({ error: 'Invalid username or password' });
});

app.post('/api/auth/logout', function (req, res) {
  req.session.destroy(function () {
    res.json({ ok: true });
  });
});

app.get('/api/images', function (_req, res) {
  const gallery = readGallery();
  res.json(gallery.images);
});

app.post('/api/images', requireAdmin, upload.array('photos', 10), function (req, res) {
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ error: 'No image files provided' });
  }

  const title = (req.body.title || '').trim();
  const caption = (req.body.caption || '').trim();
  const alt = (req.body.alt || title || 'Gallery photo').trim();
  const gallery = readGallery();
  const created = [];

  req.files.forEach(function (file, index) {
    const entry = {
      id: crypto.randomUUID(),
      path: 'images/uploads/' + file.filename,
      title: req.files.length > 1 ? (title || 'Gallery photo ' + (gallery.images.length + index + 1)) : (title || 'Gallery photo'),
      caption: caption,
      alt: alt,
      protected: false,
      createdAt: new Date().toISOString()
    };
    gallery.images.push(entry);
    created.push(entry);
  });

  writeGallery(gallery);
  res.status(201).json(created);
});

app.patch('/api/images/:id', requireAdmin, function (req, res) {
  const gallery = readGallery();
  const image = gallery.images.find(function (item) { return item.id === req.params.id; });
  if (!image) return res.status(404).json({ error: 'Image not found' });

  if (typeof req.body.title === 'string') image.title = req.body.title.trim();
  if (typeof req.body.caption === 'string') image.caption = req.body.caption.trim();
  if (typeof req.body.alt === 'string') image.alt = req.body.alt.trim();

  writeGallery(gallery);
  res.json(image);
});

app.delete('/api/images/:id', requireAdmin, function (req, res) {
  const gallery = readGallery();
  const index = gallery.images.findIndex(function (item) { return item.id === req.params.id; });
  if (index === -1) return res.status(404).json({ error: 'Image not found' });

  const image = gallery.images[index];
  if (image.protected) {
    return res.status(403).json({ error: 'This image is protected and cannot be deleted' });
  }

  if (image.path && image.path.includes('/uploads/')) {
    const filePath = path.join(ROOT, image.path.replace(/\//g, path.sep));
    if (fs.existsSync(filePath)) {
      try { fs.unlinkSync(filePath); } catch (_err) { /* ignore missing file */ }
    }
  }

  gallery.images.splice(index, 1);
  writeGallery(gallery);
  res.json({ ok: true });
});

app.use(express.static(ROOT));

app.listen(PORT, function () {
  console.log('MOP Good Shepherds site running at http://localhost:' + PORT);
  console.log('Admin panel: http://localhost:' + PORT + '/admin.html');
});

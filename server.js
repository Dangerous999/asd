require("dotenv").config();
const express = require("express");
const session = require("express-session");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const SESSION_SECRET = process.env.SESSION_SECRET;
const ROOT = __dirname;
const UPLOAD_DIR = path.join(ROOT, "uploads");
const DATA_DIR = path.join(ROOT, "data");
const DB_FILE = path.join(DATA_DIR, "files.json");

for (const dir of [UPLOAD_DIR, DATA_DIR]) fs.mkdirSync(dir, { recursive: true });
if (!ADMIN_PASSWORD || !SESSION_SECRET) {
  console.error("Set ADMIN_PASSWORD and SESSION_SECRET in your .env file.");
  process.exit(1);
}
if (!fs.existsSync(DB_FILE)) fs.writeFileSync(DB_FILE, "[]");

app.disable("x-powered-by");
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: "20kb" }));
app.use(express.urlencoded({ extended: false, limit: "20kb" }));
app.use(session({
  name: "asicyber.sid",
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", maxAge: 2 * 60 * 60 * 1000 }
}));
app.use(express.static(path.join(ROOT, "public")));

const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 8, standardHeaders: true, legacyHeaders: false });
const allowedExt = new Set([".rbxm", ".rbxmx", ".rbxl", ".rbxlx", ".zip", ".png", ".jpg", ".jpeg", ".webp", ".txt", ".pdf"]);
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, crypto.randomUUID() + ext);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!allowedExt.has(ext)) return cb(new Error("هذا النوع من الملفات غير مسموح."));
    cb(null, true);
  }
});

function readFiles() {
  try { return JSON.parse(fs.readFileSync(DB_FILE, "utf8")); } catch { return []; }
}
function writeFiles(items) {
  fs.writeFileSync(DB_FILE, JSON.stringify(items, null, 2));
}
function adminOnly(req, res, next) {
  if (req.session && req.session.isAdmin) return next();
  return res.status(401).json({ error: "يلزم تسجيل دخول الإدارة." });
}

app.get("/api/files", (_req, res) => {
  const items = readFiles().map(({ id, title, description, originalName, size, createdAt }) =>
    ({ id, title, description, originalName, size, createdAt, publisher: "ASI SCYBER", verified: true }));
  res.json(items.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
});
app.get("/api/session", (req, res) => res.json({ isAdmin: !!req.session.isAdmin }));
app.post("/api/login", loginLimiter, (req, res) => {
  const password = String(req.body.password || "");
  const a = Buffer.from(password);
  const b = Buffer.from(ADMIN_PASSWORD);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(401).json({ error: "كلمة المرور غير صحيحة." });
  }
  req.session.regenerate(err => {
    if (err) return res.status(500).json({ error: "تعذر بدء الجلسة." });
    req.session.isAdmin = true;
    res.json({ ok: true });
  });
});
app.post("/api/logout", adminOnly, (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});
app.post("/api/upload", adminOnly, upload.single("file"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "اختر ملفاً أولاً." });
  const title = String(req.body.title || "").trim().slice(0, 70);
  const description = String(req.body.description || "").trim().slice(0, 240);
  if (!title) {
    fs.unlinkSync(req.file.path);
    return res.status(400).json({ error: "اكتب اسم الملف." });
  }
  const items = readFiles();
  const item = {
    id: crypto.randomUUID(),
    title,
    description,
    originalName: path.basename(req.file.originalname).slice(0, 150),
    storedName: req.file.filename,
    size: req.file.size,
    createdAt: new Date().toISOString()
  };
  items.push(item);
  writeFiles(items);
  res.json({ ok: true, file: { id: item.id, title: item.title } });
});
app.get("/api/download/:id", (req, res) => {
  const item = readFiles().find(x => x.id === req.params.id);
  if (!item) return res.status(404).send("File not found");
  const filePath = path.join(UPLOAD_DIR, path.basename(item.storedName));
  if (!fs.existsSync(filePath)) return res.status(404).send("File not found");
  res.download(filePath, item.originalName);
});
app.delete("/api/files/:id", adminOnly, (req, res) => {
  const items = readFiles();
  const item = items.find(x => x.id === req.params.id);
  if (!item) return res.status(404).json({ error: "الملف غير موجود." });
  const filePath = path.join(UPLOAD_DIR, path.basename(item.storedName));
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  writeFiles(items.filter(x => x.id !== item.id));
  res.json({ ok: true });
});
app.use((err, _req, res, _next) => {
  const message = err instanceof multer.MulterError
    ? (err.code === "LIMIT_FILE_SIZE" ? "حجم الملف الأقصى 50MB." : "تعذر رفع الملف.")
    : (err.message || "حدث خطأ.");
  res.status(400).json({ error: message });
});

app.listen(PORT, () => console.log(`AS ICYBER running on port ${PORT}`));

const path = require('path');
const fs = require('fs');
const multer = require('multer');

const uploadsRoot = path.join(__dirname, '..', 'uploads');
const productsDir = path.join(uploadsRoot, 'products');
const categoriesDir = path.join(uploadsRoot, 'categories');

[uploadsRoot, productsDir, categoriesDir].forEach((dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const folder = req.query.folder === 'categories' ? 'categories' : 'products';
    cb(null, path.join(uploadsRoot, folder));
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const baseName = path
      .basename(file.originalname, ext)
      .replace(/[^a-zA-Z0-9_-]/g, '-')
      .slice(0, 40);
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
    cb(null, `${baseName || 'image'}-${uniqueSuffix}${ext}`);
  },
});

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif']);

const hasValidImageMagicBytes = (filePath) => {
  const fd = fs.openSync(filePath, 'r');
  try {
    const buf = Buffer.alloc(12);
    const bytesRead = fs.readSync(fd, buf, 0, 12, 0);
    if (bytesRead < 4) return false;

    // JPEG: FF D8 FF
    if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return true;
    // PNG: 89 50 4E 47 0D 0A 1A 0A
    if (
      bytesRead >= 8 &&
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47 &&
      buf[4] === 0x0d &&
      buf[5] === 0x0a &&
      buf[6] === 0x1a &&
      buf[7] === 0x0a
    ) {
      return true;
    }
    // GIF87a / GIF89a
    if (
      bytesRead >= 6 &&
      buf.toString('ascii', 0, 4) === 'GIF8' &&
      (buf[4] === 0x37 || buf[4] === 0x39) &&
      buf[5] === 0x61
    ) {
      return true;
    }
    // WEBP: RIFF....WEBP
    if (
      bytesRead >= 12 &&
      buf.toString('ascii', 0, 4) === 'RIFF' &&
      buf.toString('ascii', 8, 12) === 'WEBP'
    ) {
      return true;
    }

    return false;
  } finally {
    fs.closeSync(fd);
  }
};

const cleanupUploadedFiles = (files) => {
  files.forEach((f) => {
    if (f?.path && fs.existsSync(f.path)) {
      fs.unlink(f.path, () => {});
    }
  });
};

// Post-upload middleware verifying actual file headers match supported raster images
const validateImageSignature = (req, res, next) => {
  const files = req.files || (req.file ? [req.file] : []);
  if (files.length === 0) return next();

  try {
    for (const file of files) {
      if (!hasValidImageMagicBytes(file.path)) {
        cleanupUploadedFiles(files);
        res.status(400);
        return next(new Error('Invalid image signature. Uploaded file does not match a valid JPG, PNG, WEBP, or GIF image.'));
      }
    }
    return next();
  } catch (err) {
    cleanupUploadedFiles(files);
    res.status(400);
    return next(new Error('Unable to verify uploaded image file.'));
  }
};

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (ALLOWED_MIME_TYPES.has(file.mimetype) && ALLOWED_EXTENSIONS.has(ext)) {
    cb(null, true);
  } else {
    cb(new Error('Only JPG, PNG, WEBP, and GIF images are permitted'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB max per image
    files: 8,
  },
});

upload.validateImageSignature = validateImageSignature;

module.exports = upload;

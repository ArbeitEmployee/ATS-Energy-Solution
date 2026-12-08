const multer = require('multer');

const ALLOWED_DOCUMENT_MIMES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/jpeg',
  'image/png',
  'image/webp'
]);

const storage = multer.memoryStorage();

const documentFilter = (req, file, cb) => {
  if (ALLOWED_DOCUMENT_MIMES.has(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Only PDF, DOC, DOCX, JPG, PNG, and WEBP files are allowed.'), false);
  }
};

const uploadDocument = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max per document
  fileFilter: documentFilter
});

module.exports = uploadDocument;

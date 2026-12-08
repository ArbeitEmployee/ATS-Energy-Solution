const path = require('path');
const { cloudinary, getCorrectedTimestamp, syncTimeOffset } = require('../config/cloudinary');

/**
 * Streams a Multer file buffer directly to Cloudinary.
 * Preserves the original extension in public_id for raw documents (PDF/DOC/DOCX)
 * so downloaded files always keep their exact format and extension.
 */
async function uploadFileToCloudinary(file, folder) {
  await syncTimeOffset();
  const timestamp = getCorrectedTimestamp();
  const ext = path.extname(file.originalname || '').toLowerCase();
  const baseName = path
    .basename(file.originalname || 'document', ext)
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 50) || 'document';
  const isImage = file.mimetype?.startsWith('image/') || ['.jpg', '.jpeg', '.png', '.webp'].includes(ext);
  const resourceType = isImage ? 'image' : 'raw';
  const publicId = isImage
    ? `${baseName}_${Date.now()}`
    : `${baseName}_${Date.now()}${ext || '.pdf'}`;

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        public_id: publicId,
        timestamp,
        resource_type: resourceType
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
          originalName: file.originalname || publicId,
          mimeType: file.mimetype || 'application/pdf',
          size: file.size || 0
        });
      }
    );
    stream.end(file.buffer);
  });
}

module.exports = { uploadFileToCloudinary };

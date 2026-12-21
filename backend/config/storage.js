const crypto = require('crypto');

/**
 * Cloud / Object Storage abstraction (S3 / Cloudinary compatible).
 * In production, replace `createPresignedUploadUrl` with AWS SDK v3
 * `getSignedUrl(s3Client, new PutObjectCommand(...))` or Cloudinary signed upload params.
 */
function sanitizeFilename(filename = 'asset') {
  return String(filename)
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 80);
}

function getStorageProvider() {
  return (process.env.STORAGE_PROVIDER || 's3').toLowerCase();
}

function getPublicBaseUrl() {
  if (process.env.STORAGE_PUBLIC_BASE_URL) {
    return process.env.STORAGE_PUBLIC_BASE_URL.replace(/\/$/, '');
  }
  const bucket = process.env.STORAGE_BUCKET || 'ocp-media-bucket';
  const region = process.env.STORAGE_REGION || 'ap-south-1';
  if (getStorageProvider() === 'cloudinary') {
    return `https://res.cloudinary.com/${bucket}/auto/upload`;
  }
  return `https://${bucket}.s3.${region}.amazonaws.com`;
}

function createPresignedUploadUrl({ filename, contentType = 'application/octet-stream', folder = 'media' }) {
  const safeName = sanitizeFilename(filename);
  const key = `${folder}/${Date.now()}-${crypto.randomBytes(6).toString('hex')}-${safeName}`;
  const publicUrl = `${getPublicBaseUrl()}/${key}`;
  const expiresInSeconds = Number(process.env.STORAGE_SIGNED_URL_TTL || 900);

  // Placeholder signed upload endpoint compatible with an S3 / Cloudinary direct-upload flow.
  const uploadUrl = `${publicUrl}?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Expires=${expiresInSeconds}&contentType=${encodeURIComponent(contentType)}`;

  return {
    provider: getStorageProvider(),
    key,
    uploadUrl,
    publicUrl,
    contentType,
    expiresInSeconds,
    note: 'Direct-to-storage upload metadata (configure cloud credentials to enable live signing).'
  };
}

module.exports = {
  createPresignedUploadUrl,
  getStorageProvider,
  getPublicBaseUrl,
  sanitizeFilename
};

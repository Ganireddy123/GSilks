const cloudinary = require('cloudinary').v2;
const crypto = require('crypto');
const fs = require('fs/promises');
const path = require('path');
const ApiError = require('../utils/ApiError');
const getSafeErrorMessage = require('../utils/safeErrorMessage');

const requiredEnvVars = ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'];
const uploadDirectory = path.join(__dirname, '..', 'uploads');

const getCloudinaryMissingVars = () => {
  return requiredEnvVars.filter((key) => !process.env[key] || !String(process.env[key]).trim());
};

const ensureCloudinaryConfig = () => {
  const missing = getCloudinaryMissingVars();
  if (missing.length) {
    const error = new ApiError(503, `Cloudinary storage is not configured. Missing: ${missing.join(', ')}.`);
    error.exposeSafeMessage = true;
    throw error;
  }

  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true
  });
};

const uploadLocally = async (file, prefix) => {
  const extensionsByMimeType = {
    'image/jpeg': '.jpg',
    'image/jpg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp'
  };
  const extension = extensionsByMimeType[file.mimetype];
  if (!extension) {
    throw new ApiError(400, 'Only JPG, JPEG, PNG, and WEBP image files are allowed.');
  }

  await fs.mkdir(uploadDirectory, { recursive: true });
  const filename = `${prefix}-${Date.now()}-${crypto.randomBytes(8).toString('hex')}${extension}`;
  await fs.writeFile(path.join(uploadDirectory, filename), file.buffer, { flag: 'wx' });
  return `/uploads/${filename}`;
};

const uploadImage = async (file, { localPrefix, cloudinaryFolder, publicIdPrefix }) => {
  if (!file || !file.buffer || !file.buffer.length) {
    throw new ApiError(400, 'No valid image was provided.', ['Please choose a valid JPG, PNG, or WEBP image.']);
  }

  const provider = String(process.env.IMAGE_STORAGE_PROVIDER || '').trim().toLowerCase();
  if (provider && !['cloudinary', 'local'].includes(provider)) {
    throw new ApiError(500, 'IMAGE_STORAGE_PROVIDER must be either "cloudinary" or "local".');
  }

  const missingCloudinaryVars = getCloudinaryMissingVars();
  const selectedProvider = provider || (missingCloudinaryVars.length === 0 ? 'cloudinary' : 'local');
  if (selectedProvider === 'local') {
    const isPartialCloudinaryConfig = missingCloudinaryVars.length > 0
      && missingCloudinaryVars.length < requiredEnvVars.length;
    if (provider !== 'local' && isPartialCloudinaryConfig) {
      const error = new ApiError(
        503,
        `Cloudinary configuration is incomplete. Missing: ${missingCloudinaryVars.join(', ')}. Set IMAGE_STORAGE_PROVIDER=local to use local disk storage.`
      );
      error.exposeSafeMessage = true;
      throw error;
    }

    return uploadLocally(file, localPrefix);
  }

  ensureCloudinaryConfig();

  const publicId = `${publicIdPrefix}/${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

  try {
    const result = await new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: cloudinaryFolder,
          public_id: publicId,
          resource_type: 'image',
          overwrite: false
        },
        (error, uploadResult) => {
          if (error) {
            reject(error);
            return;
          }
          resolve(uploadResult);
        }
      );

      uploadStream.end(file.buffer);
    });

    if (!result || !result.secure_url) {
      const error = new ApiError(500, 'Cloudinary did not return a secure image URL.');
      error.exposeSafeMessage = true;
      throw error;
    }

    console.log('CLOUDINARY UPLOAD SUCCESS:', {
      public_id: result.public_id,
      secure_url_exists: Boolean(result.secure_url)
    });
    return result.secure_url;
  } catch (error) {
    const safeMessage = getSafeErrorMessage(error && error.message);
    console.error('CLOUDINARY UPLOAD ERROR:', safeMessage);
    const uploadError = new ApiError(500, safeMessage);
    uploadError.exposeSafeMessage = true;
    throw uploadError;
  }
};

const uploadProductImage = (file) => uploadImage(file, {
  localPrefix: 'product',
  cloudinaryFolder: 'gsilks/products',
  publicIdPrefix: 'gsilks-products'
});

const uploadCategoryImage = (file) => uploadImage(file, {
  localPrefix: 'collection',
  cloudinaryFolder: 'gsilks/collections',
  publicIdPrefix: 'gsilks-collections'
});

module.exports = {
  uploadProductImage,
  uploadCategoryImage
};

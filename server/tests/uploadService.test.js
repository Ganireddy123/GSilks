import { afterEach, describe, expect, it } from 'vitest';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { uploadProductImage, uploadCategoryImage } = require('../services/uploadService');

const cloudinaryVariables = [
  'CLOUDINARY_CLOUD_NAME',
  'CLOUDINARY_API_KEY',
  'CLOUDINARY_API_SECRET'
];
const originalEnvironment = new Map(
  [...cloudinaryVariables, 'IMAGE_STORAGE_PROVIDER']
    .map((key) => [key, process.env[key]])
);
const uploadDirectory = path.join(__dirname, '..', 'uploads');
let uploadedFile;

afterEach(async () => {
  if (uploadedFile) {
    await fs.unlink(uploadedFile);
    uploadedFile = undefined;
  }

  for (const [key, value] of originalEnvironment) {
    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  }
});

describe('uploadProductImage', () => {
  it('stores the image locally when Cloudinary credentials are absent', async () => {
    for (const key of cloudinaryVariables) {
      delete process.env[key];
    }
    delete process.env.IMAGE_STORAGE_PROVIDER;

    const buffer = Buffer.from('local-upload-test');
    const url = await uploadProductImage({ buffer, mimetype: 'image/png' });
    uploadedFile = path.join(uploadDirectory, path.basename(url));

    expect(url).toMatch(/^\/uploads\/product-\d+-[a-f0-9]+\.png$/);
    await expect(fs.readFile(uploadedFile)).resolves.toEqual(buffer);
  });

  it('stores collection images with a collection-specific filename', async () => {
    process.env.IMAGE_STORAGE_PROVIDER = 'local';

    const buffer = Buffer.from('local-collection-upload-test');
    const url = await uploadCategoryImage({ buffer, mimetype: 'image/webp' });
    uploadedFile = path.join(uploadDirectory, path.basename(url));

    expect(url).toMatch(/^\/uploads\/collection-\d+-[a-f0-9]+\.webp$/);
    await expect(fs.readFile(uploadedFile)).resolves.toEqual(buffer);
  });

  it('rejects unsupported image types', async () => {
    process.env.IMAGE_STORAGE_PROVIDER = 'local';

    await expect(
      uploadProductImage({ buffer: Buffer.from('not-an-image'), mimetype: 'text/plain' })
    ).rejects.toThrow('Only JPG, JPEG, PNG, and WEBP image files are allowed.');
  });
});

/** Everything outside this module may use, and nothing else. */
export { MediaModule } from './media.module.js';
export {
  UploadImageCommand,
  type ImageUpload,
  type StoredImage,
} from './application/commands/upload-image.command.js';
export { StoredImagesQuery } from './application/queries/stored-images.query.js';
export {
  ACCEPTED_IMAGES,
  MAX_STORED_EDGE,
  MAX_UPLOAD_BYTES,
  imageTypeOf,
  storedSize,
  uploadProblem,
  uploadRefusal,
  type UploadProblem,
} from './domain/upload-policy.js';

import { describe, it, expect } from 'vitest';
import {
  assertValidImageFile,
  assertValidMediaFile,
  getMediaTypeFromMime,
  isAllowedMimeType,
  MAX_IMAGE_SIZE_BYTES,
  MAX_VIDEO_SIZE_BYTES,
} from '@utils/media-validation';

describe('getMediaTypeFromMime / isAllowedMimeType', () => {
  it('classifies allowed image mime types', () => {
    expect(getMediaTypeFromMime('image/jpeg')).toBe('image');
    expect(getMediaTypeFromMime('image/png')).toBe('image');
    expect(getMediaTypeFromMime('image/webp')).toBe('image');
  });

  it('classifies allowed video mime types', () => {
    expect(getMediaTypeFromMime('video/mp4')).toBe('video');
    expect(getMediaTypeFromMime('video/webm')).toBe('video');
  });

  it('rejects an unsupported mime type', () => {
    expect(getMediaTypeFromMime('application/pdf')).toBeNull();
    expect(isAllowedMimeType('application/pdf')).toBe(false);
  });
});

describe('assertValidMediaFile', () => {
  it('accepts an image within the size limit', () => {
    expect(() => assertValidMediaFile({ mimetype: 'image/png', size: 1024 })).not.toThrow();
  });

  it('rejects an unsupported mime type with a 400 ApiError', () => {
    expect.assertions(1);
    try {
      assertValidMediaFile({ mimetype: 'application/pdf', size: 1024 });
    } catch (error) {
      expect(error).toMatchObject({ statusCode: 400 });
    }
  });

  it('rejects an image larger than MAX_IMAGE_SIZE_BYTES', () => {
    expect(() =>
      assertValidMediaFile({ mimetype: 'image/png', size: MAX_IMAGE_SIZE_BYTES + 1 }),
    ).toThrow();
  });

  it('accepts a video within the (larger) video size limit', () => {
    expect(() =>
      assertValidMediaFile({ mimetype: 'video/mp4', size: MAX_IMAGE_SIZE_BYTES + 1 }),
    ).not.toThrow();
  });

  it('rejects a video larger than MAX_VIDEO_SIZE_BYTES', () => {
    expect(() =>
      assertValidMediaFile({ mimetype: 'video/mp4', size: MAX_VIDEO_SIZE_BYTES + 1 }),
    ).toThrow();
  });
});

describe('assertValidImageFile', () => {
  it('accepts a valid image', () => {
    expect(() => assertValidImageFile({ mimetype: 'image/jpeg', size: 1024 })).not.toThrow();
  });

  it('rejects a video even though it is otherwise a valid media file', () => {
    expect(() => assertValidImageFile({ mimetype: 'video/mp4', size: 1024 })).toThrow();
  });
});

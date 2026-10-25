export const MEDIA_STORAGE_PORT = Symbol('MEDIA_STORAGE_PORT');

export interface MediaUploadInput {
  buffer: Buffer;
  fileName: string;
  mimeType: string;
  size: number;
  folder?: string;
}

export interface MediaUploadResult {
  publicId: string;
  url: string;
  fileName: string;
  folder: string;
  size: number;
}

export interface MediaStoragePort {
  upload(input: MediaUploadInput): Promise<MediaUploadResult>;
  delete(publicId: string): Promise<void>;
}


import { createHash, randomUUID } from 'node:crypto';
import {
  BadGatewayException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { EnvironmentVariables } from '../../../config/env.validation.js';
import type {
  MediaStoragePort,
  MediaUploadInput,
  MediaUploadResult,
} from '../ports/media-storage.port.js';

interface CloudinaryUploadApiResponse {
  public_id?: string;
  secure_url?: string;
  bytes?: number;
  folder?: string;
  error?: {
    message?: string;
  };
}

@Injectable()
export class CloudinaryStorageAdapter implements MediaStoragePort {
  constructor(
    private readonly configService: ConfigService<EnvironmentVariables, true>,
  ) {}

  async upload(input: MediaUploadInput): Promise<MediaUploadResult> {
    const cloudName = this.configService.get('CLOUDINARY_CLOUD_NAME', {
      infer: true,
    });
    const apiKey = this.configService.get('CLOUDINARY_API_KEY', {
      infer: true,
    });
    const apiSecret = this.configService.get('CLOUDINARY_API_SECRET', {
      infer: true,
    });
    const baseFolder = this.configService.get('CLOUDINARY_DEFAULT_FOLDER', {
      infer: true,
    });

    const subFolder = input.folder?.trim().replace(/^\/+|\/+$/g, '');
    const targetFolder = subFolder ? `${baseFolder}/${subFolder}` : baseFolder;

    if (!cloudName || !apiKey || !apiSecret) {
      const nodeEnv = this.configService.get('NODE_ENV', { infer: true });
      if (nodeEnv === 'production') {
        throw new ServiceUnavailableException(
          'Cloudinary credentials are not configured on the server',
        );
      }

      // Development local fallback when Cloudinary credentials are not yet set
      const base64 = input.buffer.toString('base64');
      return {
        publicId: `local/${targetFolder}/${randomUUID()}`,
        url: `data:${input.mimeType};base64,${base64}`,
        fileName: input.fileName,
        folder: targetFolder,
        size: input.size,
      };
    }

    const timestamp = Math.floor(Date.now() / 1000);
    const signature = this.signParams(
      {
        folder: targetFolder,
        timestamp: String(timestamp),
      },
      apiSecret,
    );

    const formData = new FormData();
    const blob = new Blob([new Uint8Array(input.buffer)], {
      type: input.mimeType,
    });
    formData.append('file', blob, input.fileName);
    formData.append('api_key', apiKey);
    formData.append('timestamp', String(timestamp));
    formData.append('folder', targetFolder);
    formData.append('signature', signature);

    const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/auto/upload`;
    const response = await fetch(endpoint, {
      method: 'POST',
      body: formData,
    });

    const payload = (await response
      .json()
      .catch(() => ({}))) as CloudinaryUploadApiResponse;

    if (!response.ok || !payload.public_id || !payload.secure_url) {
      throw new BadGatewayException(
        payload.error?.message ||
          `Cloudinary upload failed with HTTP ${response.status}`,
      );
    }

    return {
      publicId: payload.public_id,
      url: payload.secure_url,
      fileName: input.fileName,
      folder: payload.folder || targetFolder,
      size: payload.bytes ?? input.size,
    };
  }

  async delete(publicId: string): Promise<void> {
    if (publicId.startsWith('local/')) return;

    const cloudName = this.configService.get('CLOUDINARY_CLOUD_NAME', {
      infer: true,
    });
    const apiKey = this.configService.get('CLOUDINARY_API_KEY', {
      infer: true,
    });
    const apiSecret = this.configService.get('CLOUDINARY_API_SECRET', {
      infer: true,
    });

    if (!cloudName || !apiKey || !apiSecret) return;

    const timestamp = Math.floor(Date.now() / 1000);
    const signature = this.signParams(
      {
        public_id: publicId,
        timestamp: String(timestamp),
      },
      apiSecret,
    );

    const body = new URLSearchParams({
      public_id: publicId,
      api_key: apiKey,
      timestamp: String(timestamp),
      signature,
    });

    const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/destroy`;
    await fetch(endpoint, {
      method: 'POST',
      headers: {
        'content-type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
    }).catch(() => undefined);
  }

  private signParams(
    params: Record<string, string>,
    apiSecret: string,
  ): string {
    const serialized = Object.keys(params)
      .sort()
      .map((key) => `${key}=${params[key]}`)
      .join('&');

    return createHash('sha1').update(`${serialized}${apiSecret}`).digest('hex');
  }
}

import { Module } from '@nestjs/common';
import { AdminMediaController } from './admin-media.controller.js';
import { CloudinaryStorageAdapter } from './adapters/cloudinary-storage.adapter.js';
import { MediaService } from './media.service.js';
import { MEDIA_STORAGE_PORT } from './ports/media-storage.port.js';

@Module({
  controllers: [AdminMediaController],
  providers: [
    MediaService,
    {
      provide: MEDIA_STORAGE_PORT,
      useClass: CloudinaryStorageAdapter,
    },
  ],
  exports: [MediaService],
})
export class MediaModule {}


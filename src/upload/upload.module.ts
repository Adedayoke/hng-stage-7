import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bullmq';
import { ConfigModule } from '@nestjs/config';
import { UploadController } from './upload.controller';
import { UploadService } from './upload.service';
import { Upload } from '../entities/upload.entity';
import { StorageModule } from '../storage/storage.module';
import { ImageProcessor } from '../processors/image.processor';

@Module({
  imports: [
    ConfigModule,
    TypeOrmModule.forFeature([Upload]),
    BullModule.registerQueue({
      name: 'image-processing',
    }),
    StorageModule,
  ],
  controllers: [UploadController],
  providers: [UploadService, ImageProcessor],
})
export class UploadModule {}

import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Upload, UploadStatus } from '../entities/upload.entity';
import { StorageService } from '../storage/storage.service';
import sharp from 'sharp';
import * as fs from 'fs';
import * as path from 'path';

export interface ImageProcessingJob {
  uploadId: string;
  filePath: string;
  originalName: string;
  mimeType: string;
}

@Processor('image-processing')
export class ImageProcessor extends WorkerHost {
  private readonly logger = new Logger(ImageProcessor.name);

  constructor(
    @InjectRepository(Upload)
    private uploadRepository: Repository<Upload>,
    private storageService: StorageService,
  ) {
    super();
  }

  async process(job: Job<ImageProcessingJob>): Promise<void> {
    const { uploadId, filePath, originalName, mimeType } = job.data;
    
    this.logger.log(`Processing image for upload ${uploadId}`);

    try {
      // Update status to processing
      await this.uploadRepository.update(uploadId, {
        status: UploadStatus.PROCESSING,
      });

      const fileBuffer = fs.readFileSync(filePath);
      
      // Process: Resize, Compress, Thumbnail
      const [resizedBuffer, compressedBuffer, thumbnailBuffer] = await Promise.all([
        this.resizeImage(fileBuffer),
        this.compressImage(fileBuffer),
        this.createThumbnail(fileBuffer),
      ]);

      // Upload processed images to storage
      const [resizedPath, compressedPath, thumbnailPath] = await Promise.all([
        this.storageService.uploadFile(resizedBuffer, originalName, mimeType, 'resized'),
        this.storageService.uploadFile(compressedBuffer, originalName, mimeType, 'compressed'),
        this.storageService.uploadFile(thumbnailBuffer, originalName, mimeType, 'thumbnail'),
      ]);

      // Update database with processed file paths
      await this.uploadRepository.update(uploadId, {
        resizedPath,
        compressedPath,
        thumbnailPath,
        status: UploadStatus.COMPLETED,
      });

      // Clean up local file
      fs.unlinkSync(filePath);

      this.logger.log(`Successfully processed image for upload ${uploadId}`);
    } catch (error) {
      this.logger.error(`Error processing image for upload ${uploadId}: ${error.message}`);
      
      await this.uploadRepository.update(uploadId, {
        status: UploadStatus.FAILED,
        errorMessage: error.message,
      });

      throw error;
    }
  }

  private async resizeImage(buffer: Buffer): Promise<Buffer> {
    return await sharp(buffer)
      .resize(1920, 1080, {
        fit: 'inside',
        withoutEnlargement: true,
      })
      .toBuffer();
  }

  private async compressImage(buffer: Buffer): Promise<Buffer> {
    return await sharp(buffer)
      .jpeg({ quality: 80, progressive: true })
      .toBuffer();
  }

  private async createThumbnail(buffer: Buffer): Promise<Buffer> {
    return await sharp(buffer)
      .resize(200, 200, {
        fit: 'cover',
      })
      .toBuffer();
  }
}

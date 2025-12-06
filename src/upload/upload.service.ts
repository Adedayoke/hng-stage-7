import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { Upload, UploadStatus } from '../entities/upload.entity';
import { StorageService } from '../storage/storage.service';
import { ImageProcessingJob } from '../processors/image.processor';
import * as fs from 'fs';
import * as path from 'path';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class UploadService {
  constructor(
    @InjectRepository(Upload)
    private uploadRepository: Repository<Upload>,
    @InjectQueue('image-processing')
    private imageQueue: Queue,
    private storageService: StorageService,
  ) {}

  async createUpload(file: Express.Multer.File): Promise<Upload> {
    // Save file temporarily
    const uploadsDir = path.join(process.cwd(), 'uploads');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    const tempFileName = `${uuidv4()}-${file.originalname}`;
    const tempFilePath = path.join(uploadsDir, tempFileName);
    fs.writeFileSync(tempFilePath, file.buffer);

    // Upload original to storage
    const originalPath = await this.storageService.uploadFile(
      file.buffer,
      file.originalname,
      file.mimetype,
      'original',
    );

    // Create database record
    const upload = this.uploadRepository.create({
      originalName: file.originalname,
      originalPath,
      mimeType: file.mimetype,
      size: file.size,
      status: UploadStatus.PENDING,
    });

    const savedUpload = await this.uploadRepository.save(upload);

    // Add job to queue
    await this.imageQueue.add('process-image', {
      uploadId: savedUpload.id,
      filePath: tempFilePath,
      originalName: file.originalname,
      mimeType: file.mimetype,
    } as ImageProcessingJob);

    return savedUpload;
  }

  async getUploadStatus(id: string): Promise<Upload> {
    const upload = await this.uploadRepository.findOne({ where: { id } });
    
    if (!upload) {
      throw new NotFoundException(`Upload with ID ${id} not found`);
    }

    return upload;
  }

  async getUploadResult(id: string): Promise<any> {
    const upload = await this.getUploadStatus(id);

    if (upload.status !== UploadStatus.COMPLETED) {
      return {
        id: upload.id,
        status: upload.status,
        message: upload.status === UploadStatus.FAILED 
          ? upload.errorMessage 
          : 'Processing not yet complete',
      };
    }

    // Generate presigned URLs for processed images
    const [originalUrl, resizedUrl, compressedUrl, thumbnailUrl] = await Promise.all([
      this.storageService.getFileUrl(upload.originalPath),
      this.storageService.getFileUrl(upload.resizedPath),
      this.storageService.getFileUrl(upload.compressedPath),
      this.storageService.getFileUrl(upload.thumbnailPath),
    ]);

    return {
      id: upload.id,
      status: upload.status,
      originalName: upload.originalName,
      urls: {
        original: originalUrl,
        resized: resizedUrl,
        compressed: compressedUrl,
        thumbnail: thumbnailUrl,
      },
      createdAt: upload.createdAt,
      updatedAt: upload.updatedAt,
    };
  }
}

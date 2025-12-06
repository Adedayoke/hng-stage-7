import {
  Controller,
  Post,
  Get,
  Param,
  UseInterceptors,
  UploadedFile,
  ParseFilePipe,
  MaxFileSizeValidator,
  FileTypeValidator,
  HttpStatus,
  HttpCode,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { UploadService } from './upload.service';

@Controller('upload')
export class UploadController {
  constructor(private readonly uploadService: UploadService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 10 * 1024 * 1024 }), // 10MB
          new FileTypeValidator({ fileType: /(jpg|jpeg|png|gif|webp)$/ }),
        ],
      }),
    )
    file: Express.Multer.File,
  ) {
    const upload = await this.uploadService.createUpload(file);
    
    return {
      id: upload.id,
      status: upload.status,
      originalName: upload.originalName,
      message: 'File uploaded successfully and queued for processing',
    };
  }

  @Get(':id/status')
  async getUploadStatus(@Param('id') id: string) {
    const upload = await this.uploadService.getUploadStatus(id);
    
    return {
      id: upload.id,
      status: upload.status,
      originalName: upload.originalName,
      createdAt: upload.createdAt,
      updatedAt: upload.updatedAt,
      ...(upload.status === 'failed' && { error: upload.errorMessage }),
    };
  }

  @Get(':id/result')
  async getUploadResult(@Param('id') id: string) {
    return await this.uploadService.getUploadResult(id);
  }
}

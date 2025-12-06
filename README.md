# Image Processing Service

A NestJS-based image processing service with background job processing using BullMQ, file storage with Minio, and PostgreSQL database.

## Features

- **Image Upload**: Upload images via REST API
- **Background Processing**: Asynchronous image processing using BullMQ
- **Image Operations**:
  - Resize (max 1920x1080, maintains aspect ratio)
  - Compress (JPEG quality 80%)
  - Thumbnail generation (200x200)
- **Storage**: Minio object storage for all images
- **Status Tracking**: Real-time upload status monitoring
- **Result Retrieval**: Get processed image URLs

## Tech Stack

- NestJS
- TypeScript
- PostgreSQL
- Redis (for BullMQ)
- Minio (S3-compatible storage)
- Sharp (image processing)
- BullMQ (job queue)

## Prerequisites

- Node.js (v18 or higher)
- Docker and Docker Compose
- npm or yarn

## Installation

1. Clone the repository
2. Install dependencies:
```bash
$ npm install
```

3. Copy `.env` file and configure if needed (defaults are already set)

4. Start infrastructure services (PostgreSQL, Redis, Minio):
```bash
$ docker-compose up -d
```

5. Start the application:
```bash
$ npm run start:dev
```

The application will run on `http://localhost:3000`

## API Endpoints

### 1. Upload Image
**POST** `/upload`

Upload an image file for processing.

**Headers:**
- `Content-Type: multipart/form-data`

**Body:**
- `file`: Image file (JPEG, PNG, GIF, WebP, max 10MB)

**Response:**
```json
{
  "id": "uuid",
  "status": "pending",
  "originalName": "image.jpg",
  "message": "File uploaded successfully and queued for processing"
}
```

**Example (curl):**
```bash
curl -X POST http://localhost:3000/upload \
  -F "file=@/path/to/image.jpg"
```

### 2. Get Upload Status
**GET** `/upload/:id/status`

Check the processing status of an uploaded image.

**Response:**
```json
{
  "id": "uuid",
  "status": "pending|processing|completed|failed",
  "originalName": "image.jpg",
  "createdAt": "2025-12-06T10:00:00.000Z",
  "updatedAt": "2025-12-06T10:00:05.000Z"
}
```

**Example:**
```bash
curl http://localhost:3000/upload/{id}/status
```

### 3. Get Processed Results
**GET** `/upload/:id/result`

Get the processed image URLs (only available when status is "completed").

**Response:**
```json
{
  "id": "uuid",
  "status": "completed",
  "originalName": "image.jpg",
  "urls": {
    "original": "https://...",
    "resized": "https://...",
    "compressed": "https://...",
    "thumbnail": "https://..."
  },
  "createdAt": "2025-12-06T10:00:00.000Z",
  "updatedAt": "2025-12-06T10:00:10.000Z"
}
```

**Example:**
```bash
curl http://localhost:3000/upload/{id}/result
```

## Testing the Service

### Using curl:

1. Upload an image:
```bash
curl -X POST http://localhost:3000/upload \
  -F "file=@test-image.jpg"
```

2. Check status (use the ID from upload response):
```bash
curl http://localhost:3000/upload/{id}/status
```

3. Get results (once status is "completed"):
```bash
curl http://localhost:3000/upload/{id}/result
```

### Using Postman:

1. Create a POST request to `http://localhost:3000/upload`
2. Select Body → form-data
3. Add key `file` with type `File`
4. Choose an image file
5. Send the request
6. Use the returned ID to check status and results

## Services Access

- **Application**: http://localhost:3000
- **Minio Console**: http://localhost:9001 (login: minioadmin/minioadmin)
- **PostgreSQL**: localhost:5432 (user: postgres, password: postgres)
- **Redis**: localhost:6379

## Environment Variables

All environment variables are configured in `.env`:

```env
# Database
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_USER=postgres
DATABASE_PASSWORD=postgres
DATABASE_NAME=image_processing

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# Minio
MINIO_ENDPOINT=localhost
MINIO_PORT=9000
MINIO_USE_SSL=false
MINIO_ACCESS_KEY=minioadmin
MINIO_SECRET_KEY=minioadmin
MINIO_BUCKET=images

# Application
PORT=3000
UPLOAD_PATH=./uploads
MAX_FILE_SIZE=10485760
```

## Project Structure

```
src/
├── entities/
│   └── upload.entity.ts       # Database entity
├── processors/
│   └── image.processor.ts     # BullMQ processor for image processing
├── storage/
│   ├── storage.service.ts     # Minio storage service
│   └── storage.module.ts
├── upload/
│   ├── upload.controller.ts   # API endpoints
│   ├── upload.service.ts      # Business logic
│   └── upload.module.ts
├── filters/
│   └── all-exceptions.filter.ts # Global error handler
├── app.module.ts
└── main.ts
```

## Development

Run in development mode with hot reload:
```bash
$ npm run start:dev
```

Build for production:
```bash
$ npm run build
```

Run production build:
```bash
$ npm run start:prod
```

# unit tests
$ npm run test

# e2e tests
$ npm run test:e2e

# test coverage
$ npm run test:cov
```

## Troubleshooting

### Docker services not starting
```bash
$ docker-compose down -v
$ docker-compose up -d
```

### Minio bucket not created
Access Minio console at http://localhost:9001 and create bucket named `images` manually.

### Database connection issues
Ensure PostgreSQL is running:
```bash
$ docker-compose ps
```

### Redis connection issues
Check Redis is running:
```bash
$ docker exec -it image-processing-redis redis-cli ping
```

## Notes

- Maximum file size: 10MB
- Supported formats: JPEG, PNG, GIF, WebP
- All processed images are stored in Minio
- Original files are temporarily stored locally during processing
- Image URLs are presigned and valid for 24 hours

## License

MIT


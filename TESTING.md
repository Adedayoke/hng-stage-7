# Testing Guide

## Quick Test with PowerShell

### 1. Upload an image:
```powershell
# Create a test request (replace 'path\to\image.jpg' with your actual image)
curl.exe -X POST http://localhost:3000/upload `
  -F "file=@path\to\image.jpg"
```

### 2. Check status (replace {id} with the ID from step 1):
```powershell
curl.exe http://localhost:3000/upload/{id}/status
```

### 3. Get results (when status is "completed"):
```powershell
curl.exe http://localhost:3000/upload/{id}/result
```

---

## Using Postman / Thunder Client

### 1. Upload Image:
- **Method**: POST
- **URL**: `http://localhost:3000/upload`
- **Body**: 
  - Select `form-data`
  - Key: `file` (change type to "File")
  - Value: Select any image file (JPG, PNG, GIF, WebP)
- **Send** → Copy the `id` from response

### 2. Check Status:
- **Method**: GET
- **URL**: `http://localhost:3000/upload/{id}/status`
- Replace `{id}` with the ID from step 1

### 3. Get Results:
- **Method**: GET  
- **URL**: `http://localhost:3000/upload/{id}/result`
- The response will include URLs for:
  - Original image
  - Resized image (max 1920x1080)
  - Compressed image (80% quality)
  - Thumbnail (200x200)

---

## Status Values

- `pending` - Upload received, waiting in queue
- `processing` - Currently being processed
- `completed` - Processing done, results available
- `failed` - Processing failed (check error message)

---

## Test Image

If you don't have a test image, you can:
1. Download one from https://picsum.photos/1000/1000
2. Or use any JPG/PNG from your computer
3. Make sure it's under 10MB

---

## Example Response Flow

**Upload Response:**
```json
{
  "id": "abc-123-def",
  "status": "pending",
  "originalName": "photo.jpg",
  "message": "File uploaded successfully and queued for processing"
}
```

**Status Response (while processing):**
```json
{
  "id": "abc-123-def",
  "status": "processing",
  "originalName": "photo.jpg",
  "createdAt": "2025-12-06T12:00:00.000Z",
  "updatedAt": "2025-12-06T12:00:02.000Z"
}
```

**Result Response (completed):**
```json
{
  "id": "abc-123-def",
  "status": "completed",
  "originalName": "photo.jpg",
  "urls": {
    "original": "https://minio-url/...",
    "resized": "https://minio-url/...",
    "compressed": "https://minio-url/...",
    "thumbnail": "https://minio-url/..."
  },
  "createdAt": "2025-12-06T12:00:00.000Z",
  "updatedAt": "2025-12-06T12:00:05.000Z"
}
```

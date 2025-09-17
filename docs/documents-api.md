# Documents API Documentation

## Overview

The Documents API provides CRUD operations for managing file documents with upload functionality using Multer. Documents are stored in the public filesystem with metadata stored in PostgreSQL database.

## Document Schema

```json
{
  "code": "UUID (Primary Key)",
  "path": "string (file system path, max 500 chars)",
  "type": "string (document type, max 100 chars)",
  "alt": "string (alt text, max 255 chars, optional)",
  "original_name": "string (original filename)",
  "file_size": "integer (file size in bytes)",
  "mime_type": "string (MIME type)",
  "created_at": "timestamp (required)",
  "updated_at": "timestamp (required)",
  "is_active": "boolean (required, default: true)"
}
```

## File Storage

- **Storage Location**: `public/uploads/documents/`
- **File Naming**: `fieldname-timestamp-randomstring.extension`
- **Max File Size**: 10MB
- **Allowed Types**: Images (JPEG, PNG, GIF, WebP), PDFs, Documents (DOC, DOCX, XLS, XLSX), Text files (TXT, CSV)

## Authentication

All document endpoints require:
- **Authentication**: Valid JWT token
- **Admin Access**: Some endpoints require admin role

## Endpoints

### 1. Get All Documents

```http
GET /api/documents
```

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10)
- `is_active` (optional): Filter by active status (true/false)
- `type` (optional): Filter by document type

**Access**: Admin only

**Response:**
```json
{
  "success": true,
  "count": 3,
  "pagination": {
    "currentPage": 1,
    "totalPages": 1,
    "totalDocuments": 3,
    "hasNextPage": false,
    "hasPrevPage": false
  },
  "data": [
    {
      "code": "123e4567-e89b-12d3-a456-426614174000",
      "path": "uploads/documents/document-1642785600123-987654321.pdf",
      "type": "resume",
      "alt": "John Doe's resume",
      "original_name": "john_doe_resume.pdf",
      "file_size": 245760,
      "mime_type": "application/pdf",
      "created_at": "2025-01-17T10:00:00.000Z",
      "updated_at": "2025-01-17T10:00:00.000Z",
      "is_active": true
    }
  ]
}
```

### 2. Get Document by Code

```http
GET /api/documents/:code
```

**Parameters:**
- `code`: UUID of the document

**Access**: Private (authenticated users)

**Response:** Returns single document metadata.

### 3. Upload Document

```http
POST /api/documents
```

**Content-Type**: `multipart/form-data`

**Form Data:**
- `document` (file): The file to upload
- `type` (string): Document type (required)
- `alt` (string): Alt text for accessibility (optional)

**Access**: Private (authenticated users)

**Example using curl:**
```bash
curl -X POST http://localhost:5000/api/documents \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -F "document=@/path/to/file.pdf" \
  -F "type=resume" \
  -F "alt=My resume document"
```

**Response:**
```json
{
  "success": true,
  "data": {
    "code": "123e4567-e89b-12d3-a456-426614174000",
    "path": "uploads/documents/document-1642785600123-987654321.pdf",
    "type": "resume",
    "alt": "My resume document",
    "original_name": "resume.pdf",
    "file_size": 245760,
    "mime_type": "application/pdf",
    "created_at": "2025-01-17T10:00:00.000Z",
    "updated_at": "2025-01-17T10:00:00.000Z",
    "is_active": true
  }
}
```

### 4. Update Document Metadata

```http
PUT /api/documents/:code
```

**Parameters:**
- `code`: UUID of the document

**Request Body:**
```json
{
  "type": "updated-type",
  "alt": "Updated alt text",
  "isActive": false
}
```

**Access**: Private (authenticated users)

**Note**: This endpoint updates only metadata, not the file itself.

### 5. Replace Document File

```http
PUT /api/documents/:code/file
```

**Parameters:**
- `code`: UUID of the document

**Content-Type**: `multipart/form-data`

**Form Data:**
- `document` (file): The new file to replace the existing one

**Access**: Private (authenticated users)

**Response:** Returns updated document metadata with new file information.

### 6. Delete Document

```http
DELETE /api/documents/:code
```

**Parameters:**
- `code`: UUID of the document

**Access**: Admin only

**Response:**
```json
{
  "success": true,
  "message": "Document deleted successfully"
}
```

**Note**: This deletes both the database record and the physical file.

### 7. Get Documents by Type

```http
GET /api/documents/type/:type
```

**Parameters:**
- `type`: Document type to filter by

**Access**: Private (authenticated users)

**Response:** Returns all active documents matching the type.

### 8. Serve Document File

```http
GET /api/documents/:code/file
```

**Parameters:**
- `code`: UUID of the document

**Access**: Private (authenticated users)

**Response:** Returns the actual file with appropriate headers for inline display.

**Example URLs:**
- `http://localhost:5000/api/documents/123e4567-e89b-12d3-a456-426614174000/file`

### 9. Download Document File

```http
GET /api/documents/:code/download
```

**Parameters:**
- `code`: UUID of the document

**Access**: Private (authenticated users)

**Response:** Returns the file with download headers, forcing browser download.

## File Upload Validation

### Allowed MIME Types
- **Images**: `image/jpeg`, `image/jpg`, `image/png`, `image/gif`, `image/webp`
- **Documents**: `application/pdf`, `application/msword`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document`
- **Spreadsheets**: `application/vnd.ms-excel`, `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`
- **Text**: `text/plain`, `text/csv`

### File Size Limits
- **Maximum**: 10MB per file
- **Validation**: Server-side validation with Multer

### Security Features
- **File Type Validation**: Only allowed MIME types accepted
- **Unique Filenames**: Timestamp and random string prevent conflicts
- **Path Validation**: Files stored in secure public directory
- **Authentication Required**: All endpoints require valid JWT

## Error Responses

### 400 Bad Request
```json
{
  "success": false,
  "error": "Validation failed",
  "details": [
    "Type is required",
    "Alt text must be less than 255 characters"
  ]
}
```

### 400 File Upload Error
```json
{
  "success": false,
  "error": "Invalid file type. Only images, PDFs, and documents are allowed."
}
```

### 413 File Too Large
```json
{
  "success": false,
  "error": "File too large. Maximum size is 10MB."
}
```

### 404 Not Found
```json
{
  "success": false,
  "error": "Document not found"
}
```

### 404 File Not Found
```json
{
  "success": false,
  "error": "File not found on server"
}
```

## Example Usage

### Upload a Resume
```bash
curl -X POST http://localhost:5000/api/documents \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -F "document=@resume.pdf" \
  -F "type=resume" \
  -F "alt=Software Developer Resume"
```

### Get All Resume Documents
```bash
curl -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  "http://localhost:5000/api/documents/type/resume"
```

### Update Document Type
```bash
curl -X PUT http://localhost:5000/api/documents/document-uuid \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{"type": "cv", "alt": "Updated CV document"}'
```

### View Document in Browser
```bash
curl -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  "http://localhost:5000/api/documents/document-uuid/file"
```

### Download Document
```bash
curl -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -O "http://localhost:5000/api/documents/document-uuid/download"
```

## Static File Access

Documents can also be accessed directly via static file serving:

```http
GET /public/uploads/documents/filename.ext
```

**Note**: Direct static access bypasses authentication. Use the API endpoints for secure access.

## Database Schema

```sql
CREATE TABLE documents (
    code UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    path VARCHAR(500) NOT NULL,
    type VARCHAR(100) NOT NULL,
    alt VARCHAR(255),
    original_name VARCHAR(255),
    file_size INTEGER,
    mime_type VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    is_active BOOLEAN DEFAULT TRUE NOT NULL
);
```

## File System Structure

```
public/
└── uploads/
    └── documents/
        ├── document-1642785600123-987654321.pdf
        ├── document-1642785600456-123456789.png
        └── document-1642785600789-456789123.docx
```

## Notes

- All file operations include proper cleanup on errors
- Original filenames are preserved in database for user reference
- File paths are stored relative to public directory
- MIME types are automatically detected during upload
- File size is recorded for quota management
- Soft delete available through `is_active` flag
- Support for file replacement while maintaining document ID
- Both inline viewing and download options available
- Comprehensive error handling for file system operations
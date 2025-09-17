# Modules API Documentation

## Overview

The Modules API provides CRUD operations for managing system modules with permission-based access control. Each module has a UUID as primary key and supports various access rights.

## Module Schema

```json
{
  "code": "UUID (Primary Key)",
  "name": "string (required, max 255 chars)",
  "url": "string (optional, max 500 chars)",
  "rights": ["read", "create", "update", "delete", "all"],
  "created_at": "timestamp (required)",
  "updated_at": "timestamp (required)", 
  "is_active": "boolean (required, default: true)"
}
```

## Authentication

All module endpoints require:
- **Authentication**: Valid JWT token
- **Authorization**: Admin role only

## Endpoints

### 1. Get All Modules

```http
GET /api/modules
```

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10)
- `is_active` (optional): Filter by active status (true/false)

**Response:**
```json
{
  "success": true,
  "count": 4,
  "pagination": {
    "currentPage": 1,
    "totalPages": 1,
    "totalModules": 4,
    "hasNextPage": false,
    "hasPrevPage": false
  },
  "data": [
    {
      "code": "123e4567-e89b-12d3-a456-426614174000",
      "name": "User Management",
      "url": "/admin/users",
      "rights": ["read", "create", "update", "delete"],
      "created_at": "2025-01-17T10:00:00.000Z",
      "updated_at": "2025-01-17T10:00:00.000Z",
      "is_active": true
    }
  ]
}
```

### 2. Get Module by Code

```http
GET /api/modules/:code
```

**Parameters:**
- `code`: UUID of the module

**Response:**
```json
{
  "success": true,
  "data": {
    "code": "123e4567-e89b-12d3-a456-426614174000",
    "name": "User Management",
    "url": "/admin/users",
    "rights": ["read", "create", "update", "delete"],
    "created_at": "2025-01-17T10:00:00.000Z",
    "updated_at": "2025-01-17T10:00:00.000Z",
    "is_active": true
  }
}
```

### 3. Create Module

```http
POST /api/modules
```

**Request Body:**
```json
{
  "name": "User Management",
  "url": "/admin/users",
  "rights": ["read", "create", "update", "delete"],
  "isActive": true
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "code": "123e4567-e89b-12d3-a456-426614174000",
    "name": "User Management",
    "url": "/admin/users",
    "rights": ["read", "create", "update", "delete"],
    "created_at": "2025-01-17T10:00:00.000Z",
    "updated_at": "2025-01-17T10:00:00.000Z",
    "is_active": true
  }
}
```

### 4. Update Module

```http
PUT /api/modules/:code
```

**Parameters:**
- `code`: UUID of the module

**Request Body (all fields optional):**
```json
{
  "name": "Updated User Management",
  "url": "/admin/users/v2",
  "rights": ["read", "update"],
  "isActive": false
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "code": "123e4567-e89b-12d3-a456-426614174000",
    "name": "Updated User Management",
    "url": "/admin/users/v2",
    "rights": ["read", "update"],
    "created_at": "2025-01-17T10:00:00.000Z",
    "updated_at": "2025-01-17T10:30:00.000Z",
    "is_active": false
  }
}
```

### 5. Delete Module

```http
DELETE /api/modules/:code
```

**Parameters:**
- `code`: UUID of the module

**Response:**
```json
{
  "success": true,
  "message": "Module deleted successfully"
}
```

### 6. Search Modules by Rights

```http
GET /api/modules/search/by-rights?rights=read,create
```

**Query Parameters:**
- `rights`: Comma-separated list of rights to search for

**Response:**
```json
{
  "success": true,
  "count": 2,
  "data": [
    {
      "code": "123e4567-e89b-12d3-a456-426614174000",
      "name": "User Management",
      "url": "/admin/users",
      "rights": ["read", "create", "update", "delete"],
      "created_at": "2025-01-17T10:00:00.000Z",
      "updated_at": "2025-01-17T10:00:00.000Z",
      "is_active": true
    }
  ]
}
```

## Valid Rights Values

The `rights` field accepts an array with the following values:
- `"read"` - View access
- `"create"` - Create access
- `"update"` - Modify access
- `"delete"` - Delete access
- `"all"` - Full access (includes all above)

## Error Responses

### 400 Bad Request
```json
{
  "success": false,
  "error": "Validation failed",
  "details": [
    "Name is required",
    "Invalid rights: admin. Valid rights are: read, create, update, delete, all"
  ]
}
```

### 401 Unauthorized
```json
{
  "success": false,
  "error": "Not authorized to access this route"
}
```

### 403 Forbidden
```json
{
  "success": false,
  "error": "User role user is not authorized to access this route"
}
```

### 404 Not Found
```json
{
  "success": false,
  "error": "Module not found"
}
```

### 500 Server Error
```json
{
  "success": false,
  "error": "Server Error"
}
```

## Example Usage

### Create a New Module
```bash
curl -X POST http://localhost:5000/api/modules \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "name": "Content Management",
    "url": "/admin/content",
    "rights": ["read", "create", "update"],
    "isActive": true
  }'
```

### Get All Active Modules
```bash
curl -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  "http://localhost:5000/api/modules?is_active=true&page=1&limit=5"
```

### Update a Module
```bash
curl -X PUT http://localhost:5000/api/modules/123e4567-e89b-12d3-a456-426614174000 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "name": "Updated Content Management",
    "rights": ["all"]
  }'
```

### Search Modules with Specific Rights
```bash
curl -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  "http://localhost:5000/api/modules/search/by-rights?rights=read,delete"
```

## Database Schema

```sql
CREATE TABLE modules (
    code UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    url VARCHAR(500),
    rights TEXT[] DEFAULT '{}' CHECK (rights <@ ARRAY['read', 'create', 'update', 'delete', 'all']),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    is_active BOOLEAN DEFAULT TRUE NOT NULL
);
```

## Notes

- The `code` field is automatically generated as a UUID when creating a new module
- The `created_at` and `updated_at` timestamps are automatically managed
- Module names must be unique across the system
- Only admin users can access module management endpoints
- The rights array supports PostgreSQL array operations for efficient searching
- All endpoints include proper validation and error handling
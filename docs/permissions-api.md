# Permissions API Documentation

## Overview

The Permissions API provides CRUD operations for managing role-based permissions that link roles and modules. Each permission defines what rights a specific role has on a specific module.

## Schema Relationships

```
Roles (1) ←→ (Many) Permissions (Many) ←→ (1) Modules
```

### Permission Schema

```json
{
  "code": "UUID (Primary Key)",
  "roleCode": "UUID (Foreign Key to roles.code)",
  "moduleCode": "UUID (Foreign Key to modules.code)",
  "rights": ["read", "create", "update", "delete", "all"],
  "created_at": "timestamp (required)",
  "updated_at": "timestamp (required)",
  "is_active": "boolean (required, default: true)"
}
```

### Response Format with Linked Data

```json
{
  "code": "uuid",
  "rights": ["read", "create"],
  "created_at": "timestamp",
  "updated_at": "timestamp",
  "is_active": true,
  "role": {
    "code": "uuid",
    "name": "Admin",
    "description": "Administrative role",
    "is_active": true
  },
  "module": {
    "code": "uuid",
    "name": "User Management",
    "url": "/admin/users",
    "available_rights": ["read", "create", "update", "delete"],
    "is_active": true
  }
}
```

## Authentication

All permission endpoints require:
- **Authentication**: Valid JWT token
- **Authorization**: Admin role only

## Endpoints

### 1. Get All Permissions with Linked Data

```http
GET /api/permissions
```

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10)
- `is_active` (optional): Filter by active status (true/false)
- `role_code` (optional): Filter by specific role UUID
- `module_code` (optional): Filter by specific module UUID

**Response:**
```json
{
  "success": true,
  "count": 5,
  "pagination": {
    "currentPage": 1,
    "totalPages": 1,
    "totalPermissions": 5,
    "hasNextPage": false,
    "hasPrevPage": false
  },
  "data": [
    {
      "code": "123e4567-e89b-12d3-a456-426614174000",
      "rights": ["read", "create", "update"],
      "created_at": "2025-01-17T10:00:00.000Z",
      "updated_at": "2025-01-17T10:00:00.000Z",
      "is_active": true,
      "role": {
        "code": "123e4567-e89b-12d3-a456-426614174001",
        "name": "Admin",
        "description": "Administrative role",
        "is_active": true
      },
      "module": {
        "code": "123e4567-e89b-12d3-a456-426614174002",
        "name": "User Management",
        "url": "/admin/users",
        "available_rights": ["read", "create", "update", "delete"],
        "is_active": true
      }
    }
  ]
}
```

### 2. Get Permission by Code

```http
GET /api/permissions/:code
```

**Parameters:**
- `code`: UUID of the permission

**Response:** Returns single permission object with linked role and module data.

### 3. Create Permission

```http
POST /api/permissions
```

**Request Body:**
```json
{
  "roleCode": "123e4567-e89b-12d3-a456-426614174001",
  "moduleCode": "123e4567-e89b-12d3-a456-426614174002",
  "rights": ["read", "create", "update"],
  "isActive": true
}
```

**Validation Rules:**
- `roleCode` and `moduleCode` are required and must be valid UUIDs
- Role and module must exist in database
- Role-module combination must be unique
- Rights must be valid values: `["read", "create", "update", "delete", "all"]`

**Response:** Returns created permission with linked data.

### 4. Update Permission

```http
PUT /api/permissions/:code
```

**Parameters:**
- `code`: UUID of the permission to update

**Request Body (all fields optional):**
```json
{
  "roleCode": "new-role-uuid",
  "moduleCode": "new-module-uuid", 
  "rights": ["read", "update"],
  "isActive": false
}
```

**Response:** Returns updated permission with linked data.

### 5. Delete Permission

```http
DELETE /api/permissions/:code
```

**Parameters:**
- `code`: UUID of the permission to delete

**Response:**
```json
{
  "success": true,
  "message": "Permission deleted successfully"
}
```

### 6. Get Permissions by Role

```http
GET /api/permissions/role/:roleCode
```

**Parameters:**
- `roleCode`: UUID of the role

**Response:** Returns all active permissions for the specified role with module data.

**Example:**
```json
{
  "success": true,
  "count": 3,
  "data": [
    {
      "code": "permission-uuid",
      "rights": ["all"],
      "role": {
        "code": "role-uuid",
        "name": "Super Admin",
        "description": "Full access role"
      },
      "module": {
        "code": "module-uuid",
        "name": "User Management",
        "url": "/admin/users",
        "available_rights": ["read", "create", "update", "delete"],
        "is_active": true
      }
    }
  ]
}
```

### 7. Get Permissions by Module

```http
GET /api/permissions/module/:moduleCode
```

**Parameters:**
- `moduleCode`: UUID of the module

**Response:** Returns all active permissions for the specified module with role data.

## Roles API

### Role Schema

```json
{
  "code": "UUID (Primary Key)",
  "name": "string (required, unique, max 255 chars)",
  "description": "string (optional)",
  "created_at": "timestamp (required)",
  "updated_at": "timestamp (required)",
  "is_active": "boolean (required, default: true)"
}
```

### Role Endpoints

- `GET /api/roles` - Get all roles
- `GET /api/roles/:code` - Get role by UUID
- `POST /api/roles` - Create new role
- `PUT /api/roles/:code` - Update role
- `DELETE /api/roles/:code` - Delete role (cascades to permissions)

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
    "Role code is required",
    "Invalid module code format",
    "Permission already exists for this role-module combination"
  ]
}
```

### 404 Not Found
```json
{
  "success": false,
  "error": "Permission not found"
}
```

## Example Usage

### Create Permission Linking Role and Module
```bash
curl -X POST http://localhost:5000/api/permissions \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "roleCode": "role-uuid-here",
    "moduleCode": "module-uuid-here",
    "rights": ["read", "create", "update"],
    "isActive": true
  }'
```

### Get All Permissions for Admin Role
```bash
curl -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  "http://localhost:5000/api/permissions/role/admin-role-uuid"
```

### Get All Permissions for User Management Module
```bash
curl -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  "http://localhost:5000/api/permissions/module/user-management-module-uuid"
```

### Filter Permissions by Role and Active Status
```bash
curl -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  "http://localhost:5000/api/permissions?role_code=role-uuid&is_active=true"
```

## Database Schema

```sql
-- Roles table
CREATE TABLE roles (
    code UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    is_active BOOLEAN DEFAULT TRUE NOT NULL
);

-- Permissions table (links roles and modules)
CREATE TABLE permissions (
    code UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    role_code UUID NOT NULL REFERENCES roles(code) ON DELETE CASCADE,
    module_code UUID NOT NULL REFERENCES modules(code) ON DELETE CASCADE,
    rights TEXT[] DEFAULT '{}' CHECK (rights <@ ARRAY['read', 'create', 'update', 'delete', 'all']),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    UNIQUE(role_code, module_code)
);
```

## Sample Data Structure

The system comes with sample data:

**Roles:**
- Super Admin (full access)
- Admin (most permissions)
- Manager (limited permissions) 
- User (read-only access)

**Modules:**
- User Management
- Job Listings
- Content Management
- Reports

**Permission Matrix:**
- Super Admin → All modules with "all" rights
- Admin → Most modules with create/read/update rights
- Manager → Job Listings and Reports with limited rights
- User → Reports with read-only access

## Notes

- Permissions create a many-to-many relationship between roles and modules
- Each role-module combination can only have one permission record (enforced by unique constraint)
- Deleting a role or module cascades to delete related permissions
- All endpoints return linked data in object format for easy frontend consumption
- UUID primary keys ensure globally unique identifiers
- PostgreSQL array operations enable efficient rights filtering and validation
import { Request } from 'express';

// Database Entity Types
export interface User {
  id: number;
  username: string;
  email: string;
  password: string;
  full_name: string;
  role: UserRole;
  created_at: Date;
  updated_at: Date;
}

export interface Module {
  code: string;
  name: string;
  url?: string;
  rights: Right[];
  created_at: Date;
  updated_at: Date;
  is_active: boolean;
}

export interface Role {
  code: string;
  name: string;
  description?: string;
  created_at: Date;
  updated_at: Date;
  is_active: boolean;
}

export interface Permission {
  code: string;
  role_code: string;
  module_code: string;
  rights: Right[];
  created_at: Date;
  updated_at: Date;
  is_active: boolean;
}

export interface Document {
  code: string;
  path: string;
  type: string;
  alt?: string;
  original_name?: string;
  file_size?: number;
  mime_type?: string;
  created_at: Date;
  updated_at: Date;
  is_active: boolean;
}

export interface Post {
  id: number;
  title: string;
  content: string;
  category: string;
  tags: string[];
  featured: boolean;
  author_id: number;
  created_at: Date;
  updated_at: Date;
}

export interface Job {
  id: number;
  title: string;
  description: string;
  category: string;
  location: string;
  job_type: JobType;
  salary_min?: number;
  salary_max?: number;
  requirements: string[];
  benefits: string[];
  is_active: boolean;
  application_deadline?: Date;
  employer_id: number;
  created_at: Date;
  updated_at: Date;
}

// Enum Types
export type UserRole = 'user' | 'employer' | 'admin';
export type Right = 'read' | 'create' | 'update' | 'delete' | 'all';
export type JobType = 'full-time' | 'part-time' | 'contract' | 'internship' | 'remote';

// API Response Types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  details?: string[];
}

export interface PaginationMeta {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  count: number;
  pagination: PaginationMeta;
}

// Request Types with Authentication
export interface AuthenticatedRequest extends Request {
  user?: {
    id: number;
    email: string;
    username: string;
    role: UserRole;
    created_at: Date;
  };
}

// Linked Data Response Types (for APIs that return related data)
export interface PermissionWithLinkedData {
  code: string;
  rights: Right[];
  created_at: Date;
  updated_at: Date;
  is_active: boolean;
  role: {
    code: string;
    name: string;
    description?: string;
    is_active: boolean;
  };
  module: {
    code: string;
    name: string;
    url?: string;
    available_rights: Right[];
    is_active: boolean;
  };
}

// Request Body Types
export interface CreateUserRequest {
  username: string;
  email: string;
  password: string;
  fullName: string;
  role?: UserRole;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface CreateModuleRequest {
  name: string;
  url?: string;
  rights?: Right[];
  isActive?: boolean;
}

export interface CreateRoleRequest {
  name: string;
  description?: string;
  isActive?: boolean;
}

export interface CreatePermissionRequest {
  roleCode: string;
  moduleCode: string;
  rights?: Right[];
  isActive?: boolean;
}

export interface CreateDocumentRequest {
  type: string;
  alt?: string;
}

export interface UpdateDocumentRequest {
  type?: string;
  alt?: string;
  isActive?: boolean;
}

// Query Parameter Types
export interface PaginationQuery {
  page?: string;
  limit?: string;
}

export interface FilterQuery extends PaginationQuery {
  is_active?: string;
}

export interface DocumentQuery extends FilterQuery {
  type?: string;
}

export interface PermissionQuery extends FilterQuery {
  role_code?: string;
  module_code?: string;
}

// Database Pool Types
export interface DatabaseConfig {
  host: string;
  port: number;
  database: string;
  user: string;
  password: string;
  max?: number;
  idleTimeoutMillis?: number;
  connectionTimeoutMillis?: number;
}

// JWT Types
export interface JWTPayload {
  id: number;
  iat?: number;
  exp?: number;
}

// Validation Error Types
export interface ValidationError {
  field: string;
  message: string;
}

// Multer File Upload Types
export interface FileUploadRequest extends AuthenticatedRequest {
  file?: Express.Multer.File;
  files?: Express.Multer.File[];
}

// Environment Variables
export interface EnvironmentVariables {
  PORT: string;
  NODE_ENV: string;
  DB_HOST: string;
  DB_PORT: string;
  DB_NAME: string;
  DB_USER: string;
  DB_PASSWORD: string;
  JWT_SECRET: string;
  JWT_EXPIRES_IN: string;
  RATE_LIMIT_WINDOW_MS: string;
  RATE_LIMIT_MAX_REQUESTS: string;
  CORS_ORIGIN: string;
}

// Utility Types
export type Omit<T, K extends keyof T> = Pick<T, Exclude<keyof T, K>>;
export type Partial<T> = { [P in keyof T]?: T[P] };
export type Required<T> = { [P in keyof T]-?: T[P] };

// Error Types
export interface AppError extends Error {
  statusCode: number;
  isOperational: boolean;
}

export interface DatabaseError extends Error {
  code?: string;
  detail?: string;
  constraint?: string;
}
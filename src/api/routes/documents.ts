import express, { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { pool } from '../../config/database';
import { protect, authorize } from '../../middleware/auth';
import { 
  AuthenticatedRequest, 
  ApiResponse, 
  PaginatedResponse, 
  Document, 
  DocumentQuery,
  CreateDocumentRequest,
  UpdateDocumentRequest
} from '../../types';

const router: Router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadPath = path.join(__dirname, '..', '..', '..', 'public', 'uploads', 'documents');
    // Ensure directory exists
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: function (req, file, cb) {
    // Generate unique filename with timestamp and random string
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const fileExtension = path.extname(file.originalname);
    const fileName = file.fieldname + '-' + uniqueSuffix + fileExtension;
    cb(null, fileName);
  }
});

// File filter function
const fileFilter = (req: any, file: any, cb: any) => {
  // Allow common document and image types
  const allowedTypes = [
    'image/jpeg',
    'image/jpg', 
    'image/png',
    'image/gif',
    'image/webp',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/plain',
    'text/csv'
  ];

  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only images, PDFs, and documents are allowed.'), false);
  }
};

// Configure multer with options
const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  }
});

// Validation function for document data
const validateDocumentData = (data: { type?: string; alt?: string | undefined }): string[] => {
  const errors: string[] = [];
  
  if (!data.type || data.type.trim() === '') {
    errors.push('Type is required');
  }
  
  if (data.type && data.type.length > 100) {
    errors.push('Type must be less than 100 characters');
  }
  
  if (data.alt && data.alt.length > 255) {
    errors.push('Alt text must be less than 255 characters');
  }
  
  return errors;
};

// @desc    Get all documents
// @route   GET /api/documents
// @access  Private (Admin only)
router.get('/', protect, authorize('admin'), async (req: AuthenticatedRequest, res) => {
  try {
    const { page = '1', limit = '10', is_active, type }: DocumentQuery = req.query;
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const offset = (pageNum - 1) * limitNum;

    let whereConditions: string[] = [];
    let queryParams: any[] = [];
    let paramCount = 1;

    // Build WHERE clause dynamically
    if (is_active !== undefined) {
      whereConditions.push(`is_active = $${paramCount++}`);
      queryParams.push(is_active === 'true');
    }
    if (type) {
      whereConditions.push(`type ILIKE $${paramCount++}`);
      queryParams.push(`%${type}%`);
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    // Add pagination parameters
    queryParams.push(limitNum, offset);

    // Get total count
    const countQuery = `SELECT COUNT(*) FROM documents ${whereClause}`;
    const countParams = queryParams.slice(0, -2); // Remove limit and offset
    const countResult = await pool.query(countQuery, countParams);
    const totalDocuments = parseInt(countResult.rows[0].count);

    // Get documents with pagination
    const result = await pool.query(
      `SELECT code, path, type, alt, original_name, file_size, mime_type, created_at, updated_at, is_active
       FROM documents 
       ${whereClause}
       ORDER BY created_at DESC 
       LIMIT $${paramCount++} OFFSET $${paramCount++}`,
      queryParams
    );

    const response: PaginatedResponse<Document> = {
      success: true,
      count: result.rows.length,
      pagination: {
        currentPage: pageNum,
        totalPages: Math.ceil(totalDocuments / limitNum),
        totalItems: totalDocuments,
        hasNextPage: pageNum < Math.ceil(totalDocuments / limitNum),
        hasPrevPage: pageNum > 1
      },
      data: result.rows
    };

    res.status(200).json(response);
  } catch (error) {
    console.error('Get documents error:', error);
    const response: ApiResponse = {
      success: false,
      error: 'Server Error'
    };
    res.status(500).json(response);
  }
});

// @desc    Get single document by code
// @route   GET /api/documents/:code
// @access  Private
router.get('/:code', protect, async (req: AuthenticatedRequest, res) => {
  try {
    const { code } = req.params;

    // Validate UUID format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!code || !uuidRegex.test(code)) {
      const response: ApiResponse = {
        success: false,
        error: 'Invalid document code format'
      };
      res.status(400).json(response);
      return;
    }

    const result = await pool.query(
      'SELECT code, path, type, alt, original_name, file_size, mime_type, created_at, updated_at, is_active FROM documents WHERE code = $1',
      [code]
    );

    if (result.rows.length === 0) {
      const response: ApiResponse = {
        success: false,
        error: 'Document not found'
      };
      res.status(404).json(response);
      return;
    }

    const response: ApiResponse<Document> = {
      success: true,
      data: result.rows[0]
    };

    res.status(200).json(response);
  } catch (error) {
    console.error('Get document error:', error);
    const response: ApiResponse = {
      success: false,
      error: 'Server Error'
    };
    res.status(500).json(response);
  }
});

// @desc    Upload and create new document
// @route   POST /api/documents
// @access  Private
router.post('/', protect, upload.single('document'), async (req: AuthenticatedRequest, res) => {
  try {
    const { type, alt }: CreateDocumentRequest = req.body;
    const file = req.file;

    // Check if file was uploaded
    if (!file) {
      const response: ApiResponse = {
        success: false,
        error: 'No file uploaded'
      };
      res.status(400).json(response);
      return;
    }

    // Validate input data
    const validationErrors = validateDocumentData({ type: type || '', alt });
    if (validationErrors.length > 0) {
      // Delete the uploaded file if validation fails
      fs.unlinkSync(file.path);
      const response: ApiResponse = {
        success: false,
        error: 'Validation failed',
        details: validationErrors
      };
      res.status(400).json(response);
      return;
    }

    // Generate relative path for database storage
    const relativePath = path.join('uploads', 'documents', file.filename).replace(/\\/g, '/');

    // Create document record
    const result = await pool.query(
      `INSERT INTO documents (path, type, alt, original_name, file_size, mime_type, created_at, updated_at) 
       VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW()) 
       RETURNING code, path, type, alt, original_name, file_size, mime_type, created_at, updated_at, is_active`,
      [relativePath, type?.trim(), alt || null, file.originalname, file.size, file.mimetype]
    );

    const response: ApiResponse<Document> = {
      success: true,
      data: result.rows[0]
    };

    res.status(201).json(response);
  } catch (error) {
    console.error('Create document error:', error);
    
    // Delete the uploaded file if database operation fails
    if (req.file) {
      try {
        fs.unlinkSync(req.file.path);
      } catch (unlinkError) {
        console.error('Error deleting file:', unlinkError);
      }
    }
    
    const response: ApiResponse = {
      success: false,
      error: 'Server Error'
    };
    res.status(500).json(response);
  }
});

// @desc    Delete document
// @route   DELETE /api/documents/:code
// @access  Private (Admin only)
router.delete('/:code', protect, authorize('admin'), async (req: AuthenticatedRequest, res) => {
  try {
    const { code } = req.params;

    // Validate UUID format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!code || !uuidRegex.test(code)) {
      const response: ApiResponse = {
        success: false,
        error: 'Invalid document code format'
      };
      res.status(400).json(response);
      return;
    }

    // Get document to get file path
    const documentResult = await pool.query('SELECT path FROM documents WHERE code = $1', [code]);
    if (documentResult.rows.length === 0) {
      const response: ApiResponse = {
        success: false,
        error: 'Document not found'
      };
      res.status(404).json(response);
      return;
    }

    // Delete document from database
    await pool.query('DELETE FROM documents WHERE code = $1', [code]);

    // Delete file from filesystem
    try {
      const filePath = path.join(__dirname, '..', '..', '..', 'public', documentResult.rows[0].path);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    } catch (deleteError) {
      console.error('Error deleting file:', deleteError);
    }

    const response: ApiResponse = {
      success: true,
      message: 'Document deleted successfully'
    };

    res.status(200).json(response);
  } catch (error) {
    console.error('Delete document error:', error);
    const response: ApiResponse = {
      success: false,
      error: 'Server Error'
    };
    res.status(500).json(response);
  }
});

export default router;
import express, { Request, Response } from 'express';
import { pool } from '../config/database';
import { protect, authorize } from '../middleware/auth';
import { AuthenticatedRequest, Right, Module, PaginatedResponse, PaginationMeta, ApiResponse } from '../types';

const router = express.Router();

// Validation function for module data
const validateModuleData = (data: Partial<Module>): string[] => {
  const errors: string[] = [];
  
  if (!data.name || data.name.trim() === '') {
    errors.push('Name is required');
  }
  
  if (data.name && data.name.length > 255) {
    errors.push('Name must be less than 255 characters');
  }
  
  if (data.url && data.url.length > 500) {
    errors.push('URL must be less than 500 characters');
  }
  
  if (data.rights) {
    const validRights: Right[] = ['read', 'create', 'update', 'delete', 'all'];
    const invalidRights = data.rights.filter((right: Right) => !validRights.includes(right));
    if (invalidRights.length > 0) {
      errors.push(`Invalid rights: ${invalidRights.join(', ')}. Valid rights are: ${validRights.join(', ')}`);
    }
  }
  
  return errors;
};

// @desc    Get all modules
// @route   GET /api/modules
// @access  Private (Admin only)
router.get('/', protect, authorize('admin'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const offset = (page - 1) * limit;
    const isActive = req.query.is_active as string;

    let whereClause = '';
    let queryParams: any[] = [limit, offset];

    if (isActive !== undefined) {
      whereClause = 'WHERE is_active = $3';
      queryParams.push(isActive === 'true');
    }

    // Get total count
    const countQuery = isActive !== undefined 
      ? 'SELECT COUNT(*) FROM modules WHERE is_active = $1'
      : 'SELECT COUNT(*) FROM modules';
    const countParams = isActive !== undefined ? [isActive === 'true'] : [];
    const countResult = await pool.query(countQuery, countParams);
    const totalModules = parseInt(countResult.rows[0].count);

    // Get modules with pagination
    const result = await pool.query(
      `SELECT code, name, url, rights, created_at, updated_at, is_active
       FROM modules 
       ${whereClause}
       ORDER BY created_at DESC 
       LIMIT $1 OFFSET $2`,
      queryParams
    );

    const pagination: PaginationMeta = {
      currentPage: page,
      totalPages: Math.ceil(totalModules / limit),
      totalItems: totalModules,
      hasNextPage: page < Math.ceil(totalModules / limit),
      hasPrevPage: page > 1
    };

    const response: PaginatedResponse<Module> = {
      success: true,
      count: result.rows.length,
      pagination,
      data: result.rows
    };

    res.status(200).json(response);
  } catch (error) {
    console.error('Get modules error:', error);
    res.status(500).json({
      success: false,
      error: 'Server Error'
    });
  }
});

// @desc    Get single module by code (UUID)
// @route   GET /api/modules/:code
// @access  Private (Admin only)
router.get('/:code', protect, authorize('admin'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { code } = req.params;

    // Type guard to ensure code is not undefined
    if (!code) {
      return res.status(400).json({
        success: false,
        error: 'Module code is required'
      });
    }

    // Validate UUID format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(code)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid module code format'
      });
    }

    const result = await pool.query(
      'SELECT code, name, url, rights, created_at, updated_at, is_active FROM modules WHERE code = $1',
      [code]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Module not found'
      });
    }

    const response: ApiResponse<Module> = {
      success: true,
      data: result.rows[0]
    };

    res.status(200).json(response);
    return;
  } catch (error) {
    console.error('Get module error:', error);
    res.status(500).json({
      success: false,
      error: 'Server Error'
    });
    return;
  }
});

// @desc    Create new module
// @route   POST /api/modules
// @access  Private (Admin only)
router.post('/', protect, authorize('admin'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { name, url, rights = [], isActive = true } = req.body;

    // Validate input data
    const validationErrors = validateModuleData({ name, url, rights });
    if (validationErrors.length > 0) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: validationErrors
      });
    }

    // Check if module with same name already exists
    const existingModule = await pool.query(
      'SELECT code FROM modules WHERE name = $1',
      [name.trim()]
    );

    if (existingModule.rows.length > 0) {
      return res.status(400).json({
        success: false,
        error: 'Module with this name already exists'
      });
    }

    // Create module
    const result = await pool.query(
      `INSERT INTO modules (name, url, rights, is_active, created_at, updated_at) 
       VALUES ($1, $2, $3, $4, NOW(), NOW()) 
       RETURNING code, name, url, rights, created_at, updated_at, is_active`,
      [name.trim(), url || null, rights, isActive]
    );

    const response: ApiResponse<Module> = {
      success: true,
      data: result.rows[0]
    };

    res.status(201).json(response);
    return;
    return;
  } catch (error) {
    console.error('Create module error:', error);
    res.status(500).json({
      success: false,
      error: 'Server Error'
    });
    return;
  }
});

export default router;
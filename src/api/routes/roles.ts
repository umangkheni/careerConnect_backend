import express, { Router } from 'express';
import { pool } from '../../config/database';
import { protect, authorize } from '../../middleware/auth';
import { 
  AuthenticatedRequest, 
  ApiResponse, 
  PaginatedResponse, 
  Role, 
  PaginationQuery, 
  FilterQuery,
  CreateRoleRequest 
} from '../../types';

const router: Router = express.Router();

// Validation function for role data
const validateRoleData = (data: { name?: string }): string[] => {
  const errors: string[] = [];
  
  if (!data.name || data.name.trim() === '') {
    errors.push('Name is required');
  }
  
  if (data.name && data.name.length > 255) {
    errors.push('Name must be less than 255 characters');
  }
  
  return errors;
};

// @desc    Get all roles
// @route   GET /api/roles
// @access  Private (Admin only)
router.get('/', protect, authorize('admin'), async (req: AuthenticatedRequest, res) => {
  try {
    const { page = '1', limit = '10', is_active }: FilterQuery = req.query;
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const offset = (pageNum - 1) * limitNum;

    let whereClause = '';
    let queryParams: any[] = [limitNum, offset];
    let paramCount = 3;

    if (is_active !== undefined) {
      whereClause = 'WHERE is_active = $3';
      queryParams.push(is_active === 'true');
      paramCount = 4;
    }

    // Get total count
    const countQuery = is_active !== undefined 
      ? 'SELECT COUNT(*) FROM roles WHERE is_active = $1'
      : 'SELECT COUNT(*) FROM roles';
    const countParams = is_active !== undefined ? [is_active === 'true'] : [];
    const countResult = await pool.query(countQuery, countParams);
    const totalRoles = parseInt(countResult.rows[0].count);

    // Get roles with pagination
    const result = await pool.query(
      `SELECT code, name, description, created_at, updated_at, is_active
       FROM roles 
       ${whereClause}
       ORDER BY created_at DESC 
       LIMIT $1 OFFSET $2`,
      queryParams
    );

    const response: PaginatedResponse<Role> = {
      success: true,
      count: result.rows.length,
      pagination: {
        currentPage: pageNum,
        totalPages: Math.ceil(totalRoles / limitNum),
        totalItems: totalRoles,
        hasNextPage: pageNum < Math.ceil(totalRoles / limitNum),
        hasPrevPage: pageNum > 1
      },
      data: result.rows
    };

    res.status(200).json(response);
  } catch (error) {
    console.error('Get roles error:', error);
    const response: ApiResponse = {
      success: false,
      error: 'Server Error'
    };
    res.status(500).json(response);
  }
});

// @desc    Get single role by code
// @route   GET /api/roles/:code
// @access  Private (Admin only)
router.get('/:code', protect, authorize('admin'), async (req: AuthenticatedRequest, res) => {
  try {
    const { code } = req.params;

    // Validate UUID format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!code || !uuidRegex.test(code)) {
      const response: ApiResponse = {
        success: false,
        error: 'Invalid role code format'
      };
      res.status(400).json(response);
      return;
    }

    const result = await pool.query(
      'SELECT code, name, description, created_at, updated_at, is_active FROM roles WHERE code = $1',
      [code]
    );

    if (result.rows.length === 0) {
      const response: ApiResponse = {
        success: false,
        error: 'Role not found'
      };
      res.status(404).json(response);
      return;
    }

    const response: ApiResponse<Role> = {
      success: true,
      data: result.rows[0]
    };

    res.status(200).json(response);
  } catch (error) {
    console.error('Get role error:', error);
    const response: ApiResponse = {
      success: false,
      error: 'Server Error'
    };
    res.status(500).json(response);
  }
});

// @desc    Create new role
// @route   POST /api/roles
// @access  Private (Admin only)
router.post('/', protect, authorize('admin'), async (req: AuthenticatedRequest, res) => {
  try {
    const { name, description, isActive = true }: CreateRoleRequest = req.body;

    // Validate input data
    const validationErrors = validateRoleData({ name });
    if (validationErrors.length > 0) {
      const response: ApiResponse = {
        success: false,
        error: 'Validation failed',
        details: validationErrors
      };
      res.status(400).json(response);
      return;
    }

    // Check if role with same name already exists
    const existingRole = await pool.query(
      'SELECT code FROM roles WHERE name = $1',
      [name?.trim()]
    );

    if (existingRole.rows.length > 0) {
      const response: ApiResponse = {
        success: false,
        error: 'Role with this name already exists'
      };
      res.status(400).json(response);
      return;
    }

    // Create role
    const result = await pool.query(
      `INSERT INTO roles (name, description, is_active, created_at, updated_at) 
       VALUES ($1, $2, $3, NOW(), NOW()) 
       RETURNING code, name, description, created_at, updated_at, is_active`,
      [name?.trim(), description || null, isActive]
    );

    const response: ApiResponse<Role> = {
      success: true,
      data: result.rows[0]
    };

    res.status(201).json(response);
  } catch (error) {
    console.error('Create role error:', error);
    const response: ApiResponse = {
      success: false,
      error: 'Server Error'
    };
    res.status(500).json(response);
  }
});

// @desc    Update role
// @route   PUT /api/roles/:code
// @access  Private (Admin only)
router.put('/:code', protect, authorize('admin'), async (req: AuthenticatedRequest, res) => {
  try {
    const { code } = req.params;
    const { name, description, isActive } = req.body;

    // Validate UUID format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!code || !uuidRegex.test(code)) {
      const response: ApiResponse = {
        success: false,
        error: 'Invalid role code format'
      };
      res.status(400).json(response);
      return;
    }

    // Check if role exists
    const roleExists = await pool.query('SELECT code FROM roles WHERE code = $1', [code]);
    if (roleExists.rows.length === 0) {
      const response: ApiResponse = {
        success: false,
        error: 'Role not found'
      };
      res.status(404).json(response);
      return;
    }

    // Validate input data
    const validationErrors = validateRoleData({ name });
    if (validationErrors.length > 0) {
      const response: ApiResponse = {
        success: false,
        error: 'Validation failed',
        details: validationErrors
      };
      res.status(400).json(response);
      return;
    }

    // Check if another role with same name exists (excluding current role)
    if (name) {
      const existingRole = await pool.query(
        'SELECT code FROM roles WHERE name = $1 AND code != $2',
        [name.trim(), code]
      );

      if (existingRole.rows.length > 0) {
        const response: ApiResponse = {
          success: false,
          error: 'Role with this name already exists'
        };
        res.status(400).json(response);
        return;
      }
    }

    // Build update query dynamically
    const updates: string[] = [];
    const values: any[] = [];
    let paramCount = 1;

    if (name !== undefined) {
      updates.push(`name = $${paramCount++}`);
      values.push(name.trim());
    }
    if (description !== undefined) {
      updates.push(`description = $${paramCount++}`);
      values.push(description || null);
    }
    if (isActive !== undefined) {
      updates.push(`is_active = $${paramCount++}`);
      values.push(isActive);
    }

    if (updates.length === 0) {
      const response: ApiResponse = {
        success: false,
        error: 'No fields to update'
      };
      res.status(400).json(response);
      return;
    }

    updates.push(`updated_at = NOW()`);
    values.push(code);

    const query = `
      UPDATE roles 
      SET ${updates.join(', ')} 
      WHERE code = $${paramCount}
      RETURNING code, name, description, created_at, updated_at, is_active
    `;

    const result = await pool.query(query, values);

    const response: ApiResponse<Role> = {
      success: true,
      data: result.rows[0]
    };

    res.status(200).json(response);
  } catch (error) {
    console.error('Update role error:', error);
    const response: ApiResponse = {
      success: false,
      error: 'Server Error'
    };
    res.status(500).json(response);
  }
});

// @desc    Delete role
// @route   DELETE /api/roles/:code
// @access  Private (Admin only)
router.delete('/:code', protect, authorize('admin'), async (req: AuthenticatedRequest, res) => {
  try {
    const { code } = req.params;

    // Validate UUID format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!code || !uuidRegex.test(code)) {
      const response: ApiResponse = {
        success: false,
        error: 'Invalid role code format'
      };
      res.status(400).json(response);
      return;
    }

    // Check if role exists
    const roleExists = await pool.query('SELECT code FROM roles WHERE code = $1', [code]);
    if (roleExists.rows.length === 0) {
      const response: ApiResponse = {
        success: false,
        error: 'Role not found'
      };
      res.status(404).json(response);
      return;
    }

    // Delete role (this will cascade delete permissions)
    await pool.query('DELETE FROM roles WHERE code = $1', [code]);

    const response: ApiResponse = {
      success: true,
      message: 'Role deleted successfully'
    };

    res.status(200).json(response);
  } catch (error) {
    console.error('Delete role error:', error);
    const response: ApiResponse = {
      success: false,
      error: 'Server Error'
    };
    res.status(500).json(response);
  }
});

export default router;
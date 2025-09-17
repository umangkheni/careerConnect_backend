import express, { Router } from 'express';
import { pool } from '../../config/database';
import { protect, authorize } from '../../middleware/auth';
import { 
  AuthenticatedRequest, 
  ApiResponse, 
  PaginatedResponse, 
  Permission, 
  PermissionWithLinkedData,
  PermissionQuery,
  CreatePermissionRequest,
  Right
} from '../../types';

const router: Router = express.Router();

// Validation function for permission data
const validatePermissionData = (data: { roleCode?: string; moduleCode?: string; rights?: Right[] }): string[] => {
  const errors: string[] = [];
  
  if (!data.roleCode || data.roleCode.trim() === '') {
    errors.push('Role code is required');
  }
  
  if (!data.moduleCode || data.moduleCode.trim() === '') {
    errors.push('Module code is required');
  }
  
  // Validate UUID format for roleCode
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (data.roleCode && !uuidRegex.test(data.roleCode)) {
    errors.push('Invalid role code format');
  }
  
  // Validate UUID format for moduleCode
  if (data.moduleCode && !uuidRegex.test(data.moduleCode)) {
    errors.push('Invalid module code format');
  }
  
  if (data.rights) {
    const validRights: Right[] = ['read', 'create', 'update', 'delete', 'all'];
    const invalidRights = data.rights.filter(right => !validRights.includes(right));
    if (invalidRights.length > 0) {
      errors.push(`Invalid rights: ${invalidRights.join(', ')}. Valid rights are: ${validRights.join(', ')}`);
    }
  }
  
  return errors;
};

// @desc    Get all permissions with linked data
// @route   GET /api/permissions
// @access  Private (Admin only)
router.get('/', protect, authorize('admin'), async (req: AuthenticatedRequest, res) => {
  try {
    const { page = '1', limit = '10', is_active, role_code, module_code }: PermissionQuery = req.query;
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const offset = (pageNum - 1) * limitNum;

    let whereConditions: string[] = [];
    let queryParams: any[] = [];
    let paramCount = 1;

    // Build WHERE clause dynamically
    if (is_active !== undefined) {
      whereConditions.push(`p.is_active = $${paramCount++}`);
      queryParams.push(is_active === 'true');
    }
    if (role_code) {
      whereConditions.push(`p.role_code = $${paramCount++}`);
      queryParams.push(role_code);
    }
    if (module_code) {
      whereConditions.push(`p.module_code = $${paramCount++}`);
      queryParams.push(module_code);
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    // Add pagination parameters
    queryParams.push(limitNum, offset);

    // Get total count
    const countQuery = `
      SELECT COUNT(*) 
      FROM permissions p 
      JOIN roles r ON p.role_code = r.code 
      JOIN modules m ON p.module_code = m.code 
      ${whereClause}
    `;
    const countParams = queryParams.slice(0, -2); // Remove limit and offset
    const countResult = await pool.query(countQuery, countParams);
    const totalPermissions = parseInt(countResult.rows[0].count);

    // Get permissions with linked role and module data
    const result = await pool.query(
      `SELECT 
        p.code, 
        p.role_code, 
        p.module_code, 
        p.rights, 
        p.created_at, 
        p.updated_at, 
        p.is_active,
        r.name as role_name,
        r.description as role_description,
        r.is_active as role_is_active,
        m.name as module_name,
        m.url as module_url,
        m.rights as module_available_rights,
        m.is_active as module_is_active
       FROM permissions p 
       JOIN roles r ON p.role_code = r.code 
       JOIN modules m ON p.module_code = m.code 
       ${whereClause}
       ORDER BY p.created_at DESC 
       LIMIT $${paramCount++} OFFSET $${paramCount++}`,
      queryParams
    );

    // Format the response to include nested objects
    const formattedData: PermissionWithLinkedData[] = result.rows.map(row => ({
      code: row.code,
      rights: row.rights,
      created_at: row.created_at,
      updated_at: row.updated_at,
      is_active: row.is_active,
      role: {
        code: row.role_code,
        name: row.role_name,
        description: row.role_description,
        is_active: row.role_is_active
      },
      module: {
        code: row.module_code,
        name: row.module_name,
        url: row.module_url,
        available_rights: row.module_available_rights,
        is_active: row.module_is_active
      }
    }));

    const response: PaginatedResponse<PermissionWithLinkedData> = {
      success: true,
      count: formattedData.length,
      pagination: {
        currentPage: pageNum,
        totalPages: Math.ceil(totalPermissions / limitNum),
        totalItems: totalPermissions,
        hasNextPage: pageNum < Math.ceil(totalPermissions / limitNum),
        hasPrevPage: pageNum > 1
      },
      data: formattedData
    };

    res.status(200).json(response);
  } catch (error) {
    console.error('Get permissions error:', error);
    const response: ApiResponse = {
      success: false,
      error: 'Server Error'
    };
    res.status(500).json(response);
  }
});

// @desc    Get single permission by code with linked data
// @route   GET /api/permissions/:code
// @access  Private (Admin only)
router.get('/:code', protect, authorize('admin'), async (req: AuthenticatedRequest, res) => {
  try {
    const { code } = req.params;

    // Validate UUID format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!code || !uuidRegex.test(code)) {
      const response: ApiResponse = {
        success: false,
        error: 'Invalid permission code format'
      };
      res.status(400).json(response);
      return;
    }

    const result = await pool.query(
      `SELECT 
        p.code, 
        p.role_code, 
        p.module_code, 
        p.rights, 
        p.created_at, 
        p.updated_at, 
        p.is_active,
        r.name as role_name,
        r.description as role_description,
        r.is_active as role_is_active,
        m.name as module_name,
        m.url as module_url,
        m.rights as module_available_rights,
        m.is_active as module_is_active
       FROM permissions p 
       JOIN roles r ON p.role_code = r.code 
       JOIN modules m ON p.module_code = m.code 
       WHERE p.code = $1`,
      [code]
    );

    if (result.rows.length === 0) {
      const response: ApiResponse = {
        success: false,
        error: 'Permission not found'
      };
      res.status(404).json(response);
      return;
    }

    const row = result.rows[0];
    const formattedData: PermissionWithLinkedData = {
      code: row.code,
      rights: row.rights,
      created_at: row.created_at,
      updated_at: row.updated_at,
      is_active: row.is_active,
      role: {
        code: row.role_code,
        name: row.role_name,
        description: row.role_description,
        is_active: row.role_is_active
      },
      module: {
        code: row.module_code,
        name: row.module_name,
        url: row.module_url,
        available_rights: row.module_available_rights,
        is_active: row.module_is_active
      }
    };

    const response: ApiResponse<PermissionWithLinkedData> = {
      success: true,
      data: formattedData
    };

    res.status(200).json(response);
  } catch (error) {
    console.error('Get permission error:', error);
    const response: ApiResponse = {
      success: false,
      error: 'Server Error'
    };
    res.status(500).json(response);
  }
});

// @desc    Create new permission
// @route   POST /api/permissions
// @access  Private (Admin only)
router.post('/', protect, authorize('admin'), async (req: AuthenticatedRequest, res) => {
  try {
    const { roleCode, moduleCode, rights = [], isActive = true }: CreatePermissionRequest = req.body;

    // Validate input data
    const validationErrors = validatePermissionData({ roleCode, moduleCode, rights });
    if (validationErrors.length > 0) {
      const response: ApiResponse = {
        success: false,
        error: 'Validation failed',
        details: validationErrors
      };
      res.status(400).json(response);
      return;
    }

    // Check if role exists
    const roleExists = await pool.query('SELECT code FROM roles WHERE code = $1', [roleCode]);
    if (roleExists.rows.length === 0) {
      const response: ApiResponse = {
        success: false,
        error: 'Role not found'
      };
      res.status(400).json(response);
      return;
    }

    // Check if module exists
    const moduleExists = await pool.query('SELECT code FROM modules WHERE code = $1', [moduleCode]);
    if (moduleExists.rows.length === 0) {
      const response: ApiResponse = {
        success: false,
        error: 'Module not found'
      };
      res.status(400).json(response);
      return;
    }

    // Check if permission already exists for this role-module combination
    const existingPermission = await pool.query(
      'SELECT code FROM permissions WHERE role_code = $1 AND module_code = $2',
      [roleCode, moduleCode]
    );

    if (existingPermission.rows.length > 0) {
      const response: ApiResponse = {
        success: false,
        error: 'Permission already exists for this role-module combination'
      };
      res.status(400).json(response);
      return;
    }

    // Create permission
    const result = await pool.query(
      `INSERT INTO permissions (role_code, module_code, rights, is_active, created_at, updated_at) 
       VALUES ($1, $2, $3, $4, NOW(), NOW()) 
       RETURNING code, role_code, module_code, rights, created_at, updated_at, is_active`,
      [roleCode, moduleCode, rights, isActive]
    );

    // Get the created permission with linked data
    const permissionWithData = await pool.query(
      `SELECT 
        p.code, 
        p.role_code, 
        p.module_code, 
        p.rights, 
        p.created_at, 
        p.updated_at, 
        p.is_active,
        r.name as role_name,
        r.description as role_description,
        r.is_active as role_is_active,
        m.name as module_name,
        m.url as module_url,
        m.rights as module_available_rights,
        m.is_active as module_is_active
       FROM permissions p 
       JOIN roles r ON p.role_code = r.code 
       JOIN modules m ON p.module_code = m.code 
       WHERE p.code = $1`,
      [result.rows[0].code]
    );

    const row = permissionWithData.rows[0];
    const formattedData: PermissionWithLinkedData = {
      code: row.code,
      rights: row.rights,
      created_at: row.created_at,
      updated_at: row.updated_at,
      is_active: row.is_active,
      role: {
        code: row.role_code,
        name: row.role_name,
        description: row.role_description,
        is_active: row.role_is_active
      },
      module: {
        code: row.module_code,
        name: row.module_name,
        url: row.module_url,
        available_rights: row.module_available_rights,
        is_active: row.module_is_active
      }
    };

    const response: ApiResponse<PermissionWithLinkedData> = {
      success: true,
      data: formattedData
    };

    res.status(201).json(response);
  } catch (error) {
    console.error('Create permission error:', error);
    const response: ApiResponse = {
      success: false,
      error: 'Server Error'
    };
    res.status(500).json(response);
  }
});

// @desc    Delete permission
// @route   DELETE /api/permissions/:code
// @access  Private (Admin only)
router.delete('/:code', protect, authorize('admin'), async (req: AuthenticatedRequest, res) => {
  try {
    const { code } = req.params;

    // Validate UUID format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!code || !uuidRegex.test(code)) {
      const response: ApiResponse = {
        success: false,
        error: 'Invalid permission code format'
      };
      res.status(400).json(response);
      return;
    }

    // Check if permission exists
    const permissionExists = await pool.query('SELECT code FROM permissions WHERE code = $1', [code]);
    if (permissionExists.rows.length === 0) {
      const response: ApiResponse = {
        success: false,
        error: 'Permission not found'
      };
      res.status(404).json(response);
      return;
    }

    // Delete permission
    await pool.query('DELETE FROM permissions WHERE code = $1', [code]);

    const response: ApiResponse = {
      success: true,
      message: 'Permission deleted successfully'
    };

    res.status(200).json(response);
  } catch (error) {
    console.error('Delete permission error:', error);
    const response: ApiResponse = {
      success: false,
      error: 'Server Error'
    };
    res.status(500).json(response);
  }
});

export default router;
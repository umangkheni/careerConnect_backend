import express, { Router } from 'express';
import { pool } from '../../config/database';
import { protect, authorize } from '../../middleware/auth';
import { AuthenticatedRequest, ApiResponse, PaginatedResponse, User, PaginationQuery } from '../../types';

const router: Router = express.Router();

// @desc    Get all users
// @route   GET /api/users
// @access  Private/Admin
router.get('/', protect, authorize('admin'), async (req: AuthenticatedRequest, res) => {
  try {
    const { page = '1', limit = '10' }: PaginationQuery = req.query;
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const offset = (pageNum - 1) * limitNum;

    // Get total count
    const countResult = await pool.query('SELECT COUNT(*) FROM users');
    const totalUsers = parseInt(countResult.rows[0].count);

    // Get users with pagination
    const result = await pool.query(
      `SELECT id, username, email, full_name, role, created_at, updated_at 
       FROM users 
       ORDER BY created_at DESC 
       LIMIT $1 OFFSET $2`,
      [limitNum, offset]
    );

    const response: PaginatedResponse<User> = {
      success: true,
      count: result.rows.length,
      pagination: {
        currentPage: pageNum,
        totalPages: Math.ceil(totalUsers / limitNum),
        totalItems: totalUsers,
        hasNextPage: pageNum < Math.ceil(totalUsers / limitNum),
        hasPrevPage: pageNum > 1
      },
      data: result.rows
    };

    res.status(200).json(response);
  } catch (error) {
    console.error('Get users error:', error);
    const response: ApiResponse = {
      success: false,
      error: 'Server Error'
    };
    res.status(500).json(response);
  }
});

// @desc    Get single user
// @route   GET /api/users/:id
// @access  Private
router.get('/:id', protect, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;

    // Users can only see their own profile unless they're admin
    if (req.user?.role !== 'admin' && req.user?.id !== parseInt(id || '0', 10)) {
      const response: ApiResponse = {
        success: false,
        error: 'Not authorized to access this user profile'
      };
      res.status(403).json(response);
      return;
    }

    const result = await pool.query(
      `SELECT id, username, email, full_name, role, created_at, updated_at 
       FROM users WHERE id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      const response: ApiResponse = {
        success: false,
        error: 'User not found'
      };
      res.status(404).json(response);
      return;
    }

    const response: ApiResponse<User> = {
      success: true,
      data: result.rows[0]
    };

    res.status(200).json(response);
  } catch (error) {
    console.error('Get user error:', error);
    const response: ApiResponse = {
      success: false,
      error: 'Server Error'
    };
    res.status(500).json(response);
  }
});

// @desc    Update user profile
// @route   PUT /api/users/:id
// @access  Private
router.put('/:id', protect, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const { username, email, fullName } = req.body;

    // Users can only update their own profile unless they're admin
    if (req.user?.role !== 'admin' && req.user?.id !== parseInt(id || '0', 10)) {
      const response: ApiResponse = {
        success: false,
        error: 'Not authorized to update this user profile'
      };
      res.status(403).json(response);
      return;
    }

    // Check if user exists
    const userExists = await pool.query('SELECT id FROM users WHERE id = $1', [id]);
    if (userExists.rows.length === 0) {
      const response: ApiResponse = {
        success: false,
        error: 'User not found'
      };
      res.status(404).json(response);
      return;
    }

    // Check if username or email already exists (excluding current user)
    if (username || email) {
      const existingUser = await pool.query(
        'SELECT id FROM users WHERE (username = $1 OR email = $2) AND id != $3',
        [username, email, id]
      );

      if (existingUser.rows.length > 0) {
        const response: ApiResponse = {
          success: false,
          error: 'Username or email already exists'
        };
        res.status(400).json(response);
        return;
      }
    }

    // Build update query dynamically
    const updates: string[] = [];
    const values: any[] = [];
    let paramCount = 1;

    if (username) {
      updates.push(`username = $${paramCount++}`);
      values.push(username);
    }
    if (email) {
      updates.push(`email = $${paramCount++}`);
      values.push(email);
    }
    if (fullName) {
      updates.push(`full_name = $${paramCount++}`);
      values.push(fullName);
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
    values.push(id);

    const query = `
      UPDATE users 
      SET ${updates.join(', ')} 
      WHERE id = $${paramCount}
      RETURNING id, username, email, full_name, role, created_at, updated_at
    `;

    const result = await pool.query(query, values);

    const response: ApiResponse<User> = {
      success: true,
      data: result.rows[0]
    };

    res.status(200).json(response);
  } catch (error) {
    console.error('Update user error:', error);
    const response: ApiResponse = {
      success: false,
      error: 'Server Error'
    };
    res.status(500).json(response);
  }
});

// @desc    Delete user
// @route   DELETE /api/users/:id
// @access  Private/Admin
router.delete('/:id', protect, authorize('admin'), async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;

    // Check if user exists
    const userExists = await pool.query('SELECT id FROM users WHERE id = $1', [id]);
    if (userExists.rows.length === 0) {
      const response: ApiResponse = {
        success: false,
        error: 'User not found'
      };
      res.status(404).json(response);
      return;
    }

    // Delete user
    await pool.query('DELETE FROM users WHERE id = $1', [id]);

    const response: ApiResponse = {
      success: true,
      message: 'User deleted successfully'
    };

    res.status(200).json(response);
  } catch (error) {
    console.error('Delete user error:', error);
    const response: ApiResponse = {
      success: false,
      error: 'Server Error'
    };
    res.status(500).json(response);
  }
});

export default router;
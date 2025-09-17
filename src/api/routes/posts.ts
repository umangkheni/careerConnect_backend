import express, { Router } from 'express';
import { pool } from '../../config/database';
import { protect, authorize } from '../../middleware/auth';
import { AuthenticatedRequest, ApiResponse, PaginatedResponse, Post, PaginationQuery } from '../../types';

const router: Router = express.Router();

// @desc    Get all posts
// @route   GET /api/posts
// @access  Public
router.get('/', async (req, res) => {
  try {
    const { page = '1', limit = '10' }: PaginationQuery = req.query;
    const { category } = req.query;
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const offset = (pageNum - 1) * limitNum;

    let whereClause = '';
    let queryParams: any[] = [limitNum, offset];

    if (category) {
      whereClause = 'WHERE p.category = $3';
      queryParams.push(category);
    }

    // Get total count
    const countQuery = category 
      ? 'SELECT COUNT(*) FROM posts WHERE category = $1'
      : 'SELECT COUNT(*) FROM posts';
    const countParams = category ? [category] : [];
    const countResult = await pool.query(countQuery, countParams);
    const totalPosts = parseInt(countResult.rows[0].count);

    // Get posts with author information
    const result = await pool.query(
      `SELECT 
        p.id, p.title, p.content, p.category, p.tags, p.featured, 
        p.created_at, p.updated_at,
        u.username as author_username, u.full_name as author_name
       FROM posts p 
       JOIN users u ON p.author_id = u.id 
       ${whereClause}
       ORDER BY p.created_at DESC 
       LIMIT $1 OFFSET $2`,
      queryParams
    );

    const response: PaginatedResponse<Post> = {
      success: true,
      count: result.rows.length,
      pagination: {
        currentPage: pageNum,
        totalPages: Math.ceil(totalPosts / limitNum),
        totalItems: totalPosts,
        hasNextPage: pageNum < Math.ceil(totalPosts / limitNum),
        hasPrevPage: pageNum > 1
      },
      data: result.rows
    };

    res.status(200).json(response);
  } catch (error) {
    console.error('Get posts error:', error);
    const response: ApiResponse = {
      success: false,
      error: 'Server Error'
    };
    res.status(500).json(response);
  }
});

// @desc    Get single post
// @route   GET /api/posts/:id
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `SELECT 
        p.id, p.title, p.content, p.category, p.tags, p.featured, 
        p.created_at, p.updated_at,
        u.username as author_username, u.full_name as author_name, u.id as author_id
       FROM posts p 
       JOIN users u ON p.author_id = u.id 
       WHERE p.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      const response: ApiResponse = {
        success: false,
        error: 'Post not found'
      };
      res.status(404).json(response);
      return;
    }

    const response: ApiResponse<Post> = {
      success: true,
      data: result.rows[0]
    };

    res.status(200).json(response);
  } catch (error) {
    console.error('Get post error:', error);
    const response: ApiResponse = {
      success: false,
      error: 'Server Error'
    };
    res.status(500).json(response);
  }
});

// @desc    Create new post
// @route   POST /api/posts
// @access  Private
router.post('/', protect, async (req: AuthenticatedRequest, res) => {
  try {
    const { title, content, category, tags = [], featured = false } = req.body;
    const authorId = req.user?.id;

    // Validation
    if (!title || !content || !category) {
      const response: ApiResponse = {
        success: false,
        error: 'Please provide title, content, and category'
      };
      res.status(400).json(response);
      return;
    }

    // Create post
    const result = await pool.query(
      `INSERT INTO posts (title, content, category, tags, featured, author_id, created_at) 
       VALUES ($1, $2, $3, $4, $5, $6, NOW()) 
       RETURNING id, title, content, category, tags, featured, author_id, created_at`,
      [title, content, category, JSON.stringify(tags), featured, authorId]
    );

    const post = result.rows[0];

    // Get post with author info
    const postWithAuthor = await pool.query(
      `SELECT 
        p.id, p.title, p.content, p.category, p.tags, p.featured, 
        p.created_at, p.updated_at,
        u.username as author_username, u.full_name as author_name
       FROM posts p 
       JOIN users u ON p.author_id = u.id 
       WHERE p.id = $1`,
      [post.id]
    );

    const response: ApiResponse<Post> = {
      success: true,
      data: postWithAuthor.rows[0]
    };

    res.status(201).json(response);
  } catch (error) {
    console.error('Create post error:', error);
    const response: ApiResponse = {
      success: false,
      error: 'Server Error'
    };
    res.status(500).json(response);
  }
});

// @desc    Update post
// @route   PUT /api/posts/:id
// @access  Private
router.put('/:id', protect, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const { title, content, category, tags, featured } = req.body;

    // Check if post exists and user owns it (or is admin)
    const postCheck = await pool.query(
      'SELECT author_id FROM posts WHERE id = $1',
      [id]
    );

    if (postCheck.rows.length === 0) {
      const response: ApiResponse = {
        success: false,
        error: 'Post not found'
      };
      res.status(404).json(response);
      return;
    }

    if (postCheck.rows[0].author_id !== req.user?.id && req.user?.role !== 'admin') {
      const response: ApiResponse = {
        success: false,
        error: 'Not authorized to update this post'
      };
      res.status(403).json(response);
      return;
    }

    // Build update query dynamically
    const updates: string[] = [];
    const values: any[] = [];
    let paramCount = 1;

    if (title) {
      updates.push(`title = $${paramCount++}`);
      values.push(title);
    }
    if (content) {
      updates.push(`content = $${paramCount++}`);
      values.push(content);
    }
    if (category) {
      updates.push(`category = $${paramCount++}`);
      values.push(category);
    }
    if (tags) {
      updates.push(`tags = $${paramCount++}`);
      values.push(JSON.stringify(tags));
    }
    if (featured !== undefined) {
      updates.push(`featured = $${paramCount++}`);
      values.push(featured);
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
      UPDATE posts 
      SET ${updates.join(', ')} 
      WHERE id = $${paramCount}
      RETURNING id
    `;

    await pool.query(query, values);

    // Get updated post with author info
    const result = await pool.query(
      `SELECT 
        p.id, p.title, p.content, p.category, p.tags, p.featured, 
        p.created_at, p.updated_at,
        u.username as author_username, u.full_name as author_name
       FROM posts p 
       JOIN users u ON p.author_id = u.id 
       WHERE p.id = $1`,
      [id]
    );

    const response: ApiResponse<Post> = {
      success: true,
      data: result.rows[0]
    };

    res.status(200).json(response);
  } catch (error) {
    console.error('Update post error:', error);
    const response: ApiResponse = {
      success: false,
      error: 'Server Error'
    };
    res.status(500).json(response);
  }
});

// @desc    Delete post
// @route   DELETE /api/posts/:id
// @access  Private
router.delete('/:id', protect, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;

    // Check if post exists and user owns it (or is admin)
    const postCheck = await pool.query(
      'SELECT author_id FROM posts WHERE id = $1',
      [id]
    );

    if (postCheck.rows.length === 0) {
      const response: ApiResponse = {
        success: false,
        error: 'Post not found'
      };
      res.status(404).json(response);
      return;
    }

    if (postCheck.rows[0].author_id !== req.user?.id && req.user?.role !== 'admin') {
      const response: ApiResponse = {
        success: false,
        error: 'Not authorized to delete this post'
      };
      res.status(403).json(response);
      return;
    }

    // Delete post
    await pool.query('DELETE FROM posts WHERE id = $1', [id]);

    const response: ApiResponse = {
      success: true,
      message: 'Post deleted successfully'
    };

    res.status(200).json(response);
  } catch (error) {
    console.error('Delete post error:', error);
    const response: ApiResponse = {
      success: false,
      error: 'Server Error'
    };
    res.status(500).json(response);
  }
});

export default router;
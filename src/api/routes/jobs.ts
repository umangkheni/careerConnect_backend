import express, { Router } from 'express';
import { pool } from '../../config/database';
import { protect, authorize } from '../../middleware/auth';
import { AuthenticatedRequest, ApiResponse, PaginatedResponse, Job, JobType } from '../../types';

const router: Router = express.Router();

interface JobQuery {
  page?: string;
  limit?: string;
  category?: string;
  location?: string;
  jobType?: string;
  salaryMin?: string;
  salaryMax?: string;
}

// @desc    Get all jobs
// @route   GET /api/jobs
// @access  Public
router.get('/', async (req, res) => {
  try {
    const { page = '1', limit = '10', category, location, jobType, salaryMin, salaryMax }: JobQuery = req.query;
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const offset = (pageNum - 1) * limitNum;

    let whereConditions: string[] = [];
    let queryParams: any[] = [];
    let paramCount = 1;

    // Build WHERE clause dynamically
    if (category) {
      whereConditions.push(`category = $${paramCount++}`);
      queryParams.push(category);
    }
    if (location) {
      whereConditions.push(`location ILIKE $${paramCount++}`);
      queryParams.push(`%${location}%`);
    }
    if (jobType) {
      whereConditions.push(`job_type = $${paramCount++}`);
      queryParams.push(jobType);
    }
    if (salaryMin) {
      whereConditions.push(`salary_min >= $${paramCount++}`);
      queryParams.push(parseInt(salaryMin));
    }
    if (salaryMax) {
      whereConditions.push(`salary_max <= $${paramCount++}`);
      queryParams.push(parseInt(salaryMax));
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    // Add pagination parameters
    queryParams.push(limitNum, offset);

    // Get total count
    const countQuery = `SELECT COUNT(*) FROM jobs ${whereClause}`;
    const countParams = queryParams.slice(0, -2); // Remove limit and offset
    const countResult = await pool.query(countQuery, countParams);
    const totalJobs = parseInt(countResult.rows[0].count);

    // Get jobs with company information
    const result = await pool.query(
      `SELECT 
        j.id, j.title, j.description, j.category, j.location, j.job_type, 
        j.salary_min, j.salary_max, j.requirements, j.benefits, j.is_active,
        j.application_deadline, j.created_at, j.updated_at,
        u.username as employer_username, u.full_name as employer_name
       FROM jobs j 
       JOIN users u ON j.employer_id = u.id 
       ${whereClause}
       ORDER BY j.created_at DESC 
       LIMIT $${paramCount++} OFFSET $${paramCount++}`,
      queryParams
    );

    const response: PaginatedResponse<Job> = {
      success: true,
      count: result.rows.length,
      pagination: {
        currentPage: pageNum,
        totalPages: Math.ceil(totalJobs / limitNum),
        totalItems: totalJobs,
        hasNextPage: pageNum < Math.ceil(totalJobs / limitNum),
        hasPrevPage: pageNum > 1
      },
      data: result.rows
    };

    res.status(200).json(response);
  } catch (error) {
    console.error('Get jobs error:', error);
    const response: ApiResponse = {
      success: false,
      error: 'Server Error'
    };
    res.status(500).json(response);
  }
});

// @desc    Get single job
// @route   GET /api/jobs/:id
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `SELECT 
        j.id, j.title, j.description, j.category, j.location, j.job_type, 
        j.salary_min, j.salary_max, j.requirements, j.benefits, j.is_active,
        j.application_deadline, j.created_at, j.updated_at,
        u.username as employer_username, u.full_name as employer_name, u.id as employer_id
       FROM jobs j 
       JOIN users u ON j.employer_id = u.id 
       WHERE j.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      const response: ApiResponse = {
        success: false,
        error: 'Job not found'
      };
      res.status(404).json(response);
      return;
    }

    const response: ApiResponse<Job> = {
      success: true,
      data: result.rows[0]
    };

    res.status(200).json(response);
  } catch (error) {
    console.error('Get job error:', error);
    const response: ApiResponse = {
      success: false,
      error: 'Server Error'
    };
    res.status(500).json(response);
  }
});

// @desc    Create new job
// @route   POST /api/jobs
// @access  Private (Employers/Admin)
router.post('/', protect, authorize('employer', 'admin'), async (req: AuthenticatedRequest, res) => {
  try {
    const {
      title, description, category, location, jobType, salaryMin, salaryMax,
      requirements = [], benefits = [], applicationDeadline
    } = req.body;
    const employerId = req.user?.id;

    // Validation
    if (!title || !description || !category || !location || !jobType) {
      const response: ApiResponse = {
        success: false,
        error: 'Please provide title, description, category, location, and job type'
      };
      res.status(400).json(response);
      return;
    }

    // Create job
    const result = await pool.query(
      `INSERT INTO jobs (
        title, description, category, location, job_type, salary_min, salary_max,
        requirements, benefits, application_deadline, employer_id, created_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, NOW()) 
       RETURNING id, title, description, category, location, job_type, salary_min, 
                 salary_max, requirements, benefits, application_deadline, employer_id, created_at`,
      [title, description, category, location, jobType, salaryMin, salaryMax,
       JSON.stringify(requirements), JSON.stringify(benefits), applicationDeadline, employerId]
    );

    const job = result.rows[0];

    // Get job with employer info
    const jobWithEmployer = await pool.query(
      `SELECT 
        j.id, j.title, j.description, j.category, j.location, j.job_type, 
        j.salary_min, j.salary_max, j.requirements, j.benefits, j.is_active,
        j.application_deadline, j.created_at, j.updated_at,
        u.username as employer_username, u.full_name as employer_name
       FROM jobs j 
       JOIN users u ON j.employer_id = u.id 
       WHERE j.id = $1`,
      [job.id]
    );

    const response: ApiResponse<Job> = {
      success: true,
      data: jobWithEmployer.rows[0]
    };

    res.status(201).json(response);
  } catch (error) {
    console.error('Create job error:', error);
    const response: ApiResponse = {
      success: false,
      error: 'Server Error'
    };
    res.status(500).json(response);
  }
});

// @desc    Update job
// @route   PUT /api/jobs/:id
// @access  Private (Employer who created it/Admin)
router.put('/:id', protect, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const {
      title, description, category, location, jobType, salaryMin, salaryMax,
      requirements, benefits, applicationDeadline, isActive
    } = req.body;

    // Check if job exists and user owns it (or is admin)
    const jobCheck = await pool.query(
      'SELECT employer_id FROM jobs WHERE id = $1',
      [id]
    );

    if (jobCheck.rows.length === 0) {
      const response: ApiResponse = {
        success: false,
        error: 'Job not found'
      };
      res.status(404).json(response);
      return;
    }

    if (jobCheck.rows[0].employer_id !== req.user?.id && req.user?.role !== 'admin') {
      const response: ApiResponse = {
        success: false,
        error: 'Not authorized to update this job'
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
    if (description) {
      updates.push(`description = $${paramCount++}`);
      values.push(description);
    }
    if (category) {
      updates.push(`category = $${paramCount++}`);
      values.push(category);
    }
    if (location) {
      updates.push(`location = $${paramCount++}`);
      values.push(location);
    }
    if (jobType) {
      updates.push(`job_type = $${paramCount++}`);
      values.push(jobType);
    }
    if (salaryMin !== undefined) {
      updates.push(`salary_min = $${paramCount++}`);
      values.push(salaryMin);
    }
    if (salaryMax !== undefined) {
      updates.push(`salary_max = $${paramCount++}`);
      values.push(salaryMax);
    }
    if (requirements) {
      updates.push(`requirements = $${paramCount++}`);
      values.push(JSON.stringify(requirements));
    }
    if (benefits) {
      updates.push(`benefits = $${paramCount++}`);
      values.push(JSON.stringify(benefits));
    }
    if (applicationDeadline) {
      updates.push(`application_deadline = $${paramCount++}`);
      values.push(applicationDeadline);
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
    values.push(id);

    const query = `
      UPDATE jobs 
      SET ${updates.join(', ')} 
      WHERE id = $${paramCount}
      RETURNING id
    `;

    await pool.query(query, values);

    // Get updated job with employer info
    const result = await pool.query(
      `SELECT 
        j.id, j.title, j.description, j.category, j.location, j.job_type, 
        j.salary_min, j.salary_max, j.requirements, j.benefits, j.is_active,
        j.application_deadline, j.created_at, j.updated_at,
        u.username as employer_username, u.full_name as employer_name
       FROM jobs j 
       JOIN users u ON j.employer_id = u.id 
       WHERE j.id = $1`,
      [id]
    );

    const response: ApiResponse<Job> = {
      success: true,
      data: result.rows[0]
    };

    res.status(200).json(response);
  } catch (error) {
    console.error('Update job error:', error);
    const response: ApiResponse = {
      success: false,
      error: 'Server Error'
    };
    res.status(500).json(response);
  }
});

// @desc    Delete job
// @route   DELETE /api/jobs/:id
// @access  Private (Employer who created it/Admin)
router.delete('/:id', protect, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;

    // Check if job exists and user owns it (or is admin)
    const jobCheck = await pool.query(
      'SELECT employer_id FROM jobs WHERE id = $1',
      [id]
    );

    if (jobCheck.rows.length === 0) {
      const response: ApiResponse = {
        success: false,
        error: 'Job not found'
      };
      res.status(404).json(response);
      return;
    }

    if (jobCheck.rows[0].employer_id !== req.user?.id && req.user?.role !== 'admin') {
      const response: ApiResponse = {
        success: false,
        error: 'Not authorized to delete this job'
      };
      res.status(403).json(response);
      return;
    }

    // Delete job
    await pool.query('DELETE FROM jobs WHERE id = $1', [id]);

    const response: ApiResponse = {
      success: true,
      message: 'Job deleted successfully'
    };

    res.status(200).json(response);
  } catch (error) {
    console.error('Delete job error:', error);
    const response: ApiResponse = {
      success: false,
      error: 'Server Error'
    };
    res.status(500).json(response);
  }
});

export default router;
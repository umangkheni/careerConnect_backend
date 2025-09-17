import express, { Router } from 'express';
import bcrypt from 'bcryptjs';
import { pool } from '../../config/database';
import { generateToken } from '../../middleware/auth';
import { authLimiter } from '../../middleware';
import { AuthenticatedRequest, CreateUserRequest, LoginRequest, ApiResponse, User } from '../../types';

const router: Router = express.Router();

// @desc    Register user
// @route   POST /api/auth/register
// @access  Public
router.post('/register', authLimiter, async (req: AuthenticatedRequest, res) => {
  try {
    const { username, email, password, fullName, role = 'admin' }: CreateUserRequest & { role?: string } = req.body;

    // Validation
    if (!username || !email || !password || !fullName) {
      const response: ApiResponse = {
        success: false,
        error: 'Please provide username, email, password, and full name'
      };
      res.status(400).json(response);
      return;
    }

    // Check if user already exists
    const existingUser = await pool.query(
      'SELECT id FROM users WHERE email = $1 OR username = $2',
      [email, username]
    );

    if (existingUser.rows.length > 0) {
      const response: ApiResponse = {
        success: false,
        error: 'User already exists with this email or username'
      };
      res.status(400).json(response);
      return;
    }

    // Hash password
    const salt = await bcrypt.genSalt(12);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user
    const newUser = await pool.query(
      `INSERT INTO users (username, email, password, full_name, role, created_at) 
       VALUES ($1, $2, $3, $4, $5, NOW()) 
       RETURNING id, username, email, full_name, role, created_at`,
      [username, email, hashedPassword, fullName, role]
    );

    const user = newUser.rows[0];

    // Generate token
    const token = generateToken(user.id);

    const response: ApiResponse<{ user: Partial<User>; token: string }> = {
      success: true,
      data: {
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          full_name: user.full_name,
          role: user.role,
          created_at: user.created_at
        },
        token
      }
    };

    res.status(201).json(response);
  } catch (error) {
    console.error('Register error:', error);
    const response: ApiResponse = {
      success: false,
      error: 'Server Error'
    };
    res.status(500).json(response);
  }
});

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
router.post('/login', authLimiter, async (req: AuthenticatedRequest, res) => {
  try {
    const { email, password }: LoginRequest = req.body;

    // Validation
    if (!email || !password) {
      const response: ApiResponse = {
        success: false,
        error: 'Please provide email and password'
      };
      res.status(400).json(response);
      return;
    }

    // Check for user
    const result = await pool.query(
      'SELECT id, username, email, password, full_name, role, created_at FROM users WHERE email = $1',
      [email]
    );

    if (result.rows.length === 0) {
      const response: ApiResponse = {
        success: false,
        error: 'Invalid credentials'
      };
      res.status(401).json(response);
      return;
    }

    const user = result.rows[0];

    // Check password
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      const response: ApiResponse = {
        success: false,
        error: 'Invalid credentials'
      };
      res.status(401).json(response);
      return;
    }

    // Generate token
    const token = generateToken(user.id);

    const response: ApiResponse<{ user: Partial<User>; token: string }> = {
      success: true,
      data: {
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          full_name: user.full_name,
          role: user.role,
          created_at: user.created_at
        },
        token
      }
    };

    res.status(200).json(response);
  } catch (error) {
    console.error('Login error:', error);
    const response: ApiResponse = {
      success: false,
      error: 'Server Error'
    };
    res.status(500).json(response);
  }
});

// @desc    Get current logged in user
// @route   GET /api/auth/me
// @access  Private
router.get('/me', async (req: AuthenticatedRequest, res) => {
  try {
    // This would be used with protect middleware
    const response: ApiResponse<Partial<User> | undefined> = {
      success: true,
      data: req.user
    };
    res.status(200).json(response);
  } catch (error) {
    console.error('Get me error:', error);
    const response: ApiResponse = {
      success: false,
      error: 'Server Error'
    };
    res.status(500).json(response);
  }
});

export default router;
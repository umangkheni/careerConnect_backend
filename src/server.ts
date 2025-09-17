import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import path from 'path';
import { Server } from 'http';

// Load environment variables
dotenv.config();

// Import configurations and middleware
import { testConnection } from './config/database';
import { 
  corsOptions, 
  limiter, 
  errorHandler, 
  notFound, 
  requestLogger 
} from './middleware/index';

// Import routes
import authRoutes from './api/routes/auth';
import userRoutes from './api/routes/users';
import postRoutes from './api/routes/posts';
import jobRoutes from './api/routes/jobs';
import moduleRoutes from './routes/modules';
import roleRoutes from './api/routes/roles';
import permissionRoutes from './api/routes/permissions';
import documentRoutes from './api/routes/documents';

// Create Express app
const app: Application = express();

// Trust proxy (important for rate limiting behind reverse proxy)
app.set('trust proxy', 1);

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
  crossOriginEmbedderPolicy: false
}));

// CORS middleware
app.use(cors(corsOptions));

// Rate limiting
app.use('/api/', limiter);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Serve static files from public directory
app.use('/public', express.static(path.join(__dirname, '..', 'public')));

// Logging middleware
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
  app.use(requestLogger);
}

// Health check endpoint
app.get('/health', (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: 'CareerConnect API is running!',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
    version: '1.0.0'
  });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/modules', moduleRoutes);
app.use('/api/roles', roleRoutes);
app.use('/api/permissions', permissionRoutes);
app.use('/api/documents', documentRoutes);

// Welcome route
app.get('/', (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: 'Welcome to CareerConnect API',
    documentation: '/api/docs',
    health: '/health',
    endpoints: {
      auth: '/api/auth',
      users: '/api/users',
      posts: '/api/posts',
      jobs: '/api/jobs',
      modules: '/api/modules',
      roles: '/api/roles',
      permissions: '/api/permissions',
      documents: '/api/documents'
    }
  });
});

// Error handling middleware (must be last)
app.use(notFound);
app.use(errorHandler);

// Server configuration
const PORT: number = parseInt(process.env.PORT || '5000', 10);
const NODE_ENV: string = process.env.NODE_ENV || 'development';

// Start server
const startServer = async (): Promise<void> => {
  try {
    // Test database connection
    await testConnection();

    // Start the server
    const server: Server = app.listen(PORT, () => {
      console.log('🚀 =====================================');
      console.log(`🌟 CareerConnect API Server Started!`);
      console.log('🚀 =====================================');
      console.log(`📊 Environment: ${NODE_ENV}`);
      console.log(`🔗 Server running on port: ${PORT}`);
      console.log(`🌐 Local URL: http://localhost:${PORT}`);
      console.log(`🏥 Health Check: http://localhost:${PORT}/health`);
      console.log('🚀 =====================================');
      
      if (NODE_ENV === 'development') {
        console.log('📚 Available endpoints:');
        console.log('   🔐 Auth: http://localhost:' + PORT + '/api/auth');
        console.log('   👥 Users: http://localhost:' + PORT + '/api/users');
        console.log('   📝 Posts: http://localhost:' + PORT + '/api/posts');
        console.log('   💼 Jobs: http://localhost:' + PORT + '/api/jobs');
        console.log('   🧩 Modules: http://localhost:' + PORT + '/api/modules');
        console.log('   👤 Roles: http://localhost:' + PORT + '/api/roles');
        console.log('   🔑 Permissions: http://localhost:' + PORT + '/api/permissions');
        console.log('   📄 Documents: http://localhost:' + PORT + '/api/documents');
        console.log('🚀 =====================================');
      }
    });

    // Graceful shutdown
    process.on('SIGTERM', () => {
      console.log('\n🔄 SIGTERM received. Shutting down gracefully...');
      server.close(() => {
        console.log('✅ Server closed successfully');
        process.exit(0);
      });
    });

    process.on('SIGINT', () => {
      console.log('\n🔄 SIGINT received. Shutting down gracefully...');
      server.close(() => {
        console.log('✅ Server closed successfully');
        process.exit(0);
      });
    });

  } catch (error) {
    console.error('❌ Failed to start server:', (error as Error).message);
    process.exit(1);
  }
};

// Handle uncaught exceptions
process.on('uncaughtException', (err: Error) => {
  console.error('🚨 Uncaught Exception:', err);
  process.exit(1);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err: Error) => {
  console.error('🚨 Unhandled Promise Rejection:', err);
  process.exit(1);
});

// Start the server
startServer();

export default app;
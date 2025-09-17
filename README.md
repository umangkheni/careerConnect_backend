# CareerConnect Backend API

A comprehensive Express.js backend API with PostgreSQL database for a career platform. This API provides authentication, user management, job listings, and career-related content management.

## 🚀 Features

- **Authentication & Authorization**: JWT-based auth with role-based access control
- **User Management**: User registration, login, profile management
- **Job Management**: Create, read, update, delete job listings
- **Content Management**: Blog posts and career articles
- **Module Management**: System modules with permission-based access control
- **Role & Permission Management**: Role-based access control with granular permissions
- **Document Management**: File upload and management with Multer integration
- **Security**: Rate limiting, CORS, Helmet security headers
- **Database**: PostgreSQL with connection pooling
- **Validation**: Input validation and error handling
- **Logging**: Request logging and error tracking

## 📋 Prerequisites

Before running this application, make sure you have:

- Node.js (v16 or higher)
- PostgreSQL (v12 or higher)
- npm or yarn package manager

## 🛠️ Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/umangkheni/careerConnect_backend.git
   cd careerConnect_backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```
   
   Edit the `.env` file with your configuration:
   ```env
   # Server Configuration
   PORT=5000
   NODE_ENV=development

   # Database Configuration
   DB_HOST=localhost
   DB_PORT=5432
   DB_NAME=career_connect
   DB_USER=postgres
   DB_PASSWORD=your_password_here

   # JWT Configuration
   JWT_SECRET=your_super_secret_jwt_key_here_make_it_long_and_complex
   JWT_EXPIRES_IN=7d

   # Rate Limiting
   RATE_LIMIT_WINDOW_MS=900000
   RATE_LIMIT_MAX_REQUESTS=100

   # CORS Configuration
   CORS_ORIGIN=http://localhost:3000
   ```

4. **Set up PostgreSQL database**
   
   Create a new database:
   ```sql
   CREATE DATABASE career_connect;
   ```
   
   Run the schema script:
   ```bash
   psql -U postgres -d career_connect -f database/schema.sql
   ```

5. **Start the server**
   
   For development:
   ```bash
   npm run dev
   ```
   
   For production:
   ```bash
   npm start
   ```

## 📚 API Endpoints

### Authentication
- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user (protected)

### Users
- `GET /api/users` - Get all users (admin only)
- `GET /api/users/:id` - Get user by ID
- `PUT /api/users/:id` - Update user profile
- `DELETE /api/users/:id` - Delete user (admin only)

### Posts
- `GET /api/posts` - Get all posts
- `GET /api/posts/:id` - Get post by ID
- `POST /api/posts` - Create new post (protected)
- `PUT /api/posts/:id` - Update post (author/admin only)
- `DELETE /api/posts/:id` - Delete post (author/admin only)

### Jobs
- `GET /api/jobs` - Get all jobs (with filtering)
- `GET /api/jobs/:id` - Get job by ID
- `POST /api/jobs` - Create new job (employer/admin only)
- `PUT /api/jobs/:id` - Update job (employer/admin only)
- `DELETE /api/jobs/:id` - Delete job (employer/admin only)

### Modules
- `GET /api/modules` - Get all modules (admin only)
- `GET /api/modules/:code` - Get module by UUID (admin only)
- `POST /api/modules` - Create new module (admin only)
- `PUT /api/modules/:code` - Update module (admin only)
- `DELETE /api/modules/:code` - Delete module (admin only)
- `GET /api/modules/search/by-rights` - Search modules by rights (admin only)

### Roles
- `GET /api/roles` - Get all roles (admin only)
- `GET /api/roles/:code` - Get role by UUID (admin only)
- `POST /api/roles` - Create new role (admin only)
- `PUT /api/roles/:code` - Update role (admin only)
- `DELETE /api/roles/:code` - Delete role (admin only)

### Permissions
- `GET /api/permissions` - Get all permissions with linked data (admin only)
- `GET /api/permissions/:code` - Get permission by UUID (admin only)
- `POST /api/permissions` - Create new permission (admin only)
- `PUT /api/permissions/:code` - Update permission (admin only)
- `DELETE /api/permissions/:code` - Delete permission (admin only)
- `GET /api/permissions/role/:roleCode` - Get permissions by role (admin only)
- `GET /api/permissions/module/:moduleCode` - Get permissions by module (admin only)

### Documents
- `GET /api/documents` - Get all documents (admin only)
- `GET /api/documents/:code` - Get document by UUID (private)
- `POST /api/documents` - Upload new document (private)
- `PUT /api/documents/:code` - Update document metadata (private)
- `PUT /api/documents/:code/file` - Replace document file (private)
- `DELETE /api/documents/:code` - Delete document (admin only)
- `GET /api/documents/type/:type` - Get documents by type (private)
- `GET /api/documents/:code/file` - Serve document file (private)
- `GET /api/documents/:code/download` - Download document file (private)

### Health Check
- `GET /health` - Server health check
- `GET /` - API welcome message

## 📖 API Documentation

Detailed API documentation is available in the `docs/` directory:
- [Modules API Documentation](docs/modules-api.md) - Complete guide for module management
- [Permissions API Documentation](docs/permissions-api.md) - Complete guide for role-based permissions
- [Documents API Documentation](docs/documents-api.md) - Complete guide for file upload and management

## 🏗️ Project Structure

```
careerConnect_backend/
├── config/
│   └── database.js          # Database configuration
├── middleware/
│   ├── index.js             # General middleware
│   └── auth.js              # Authentication middleware
├── routes/
│   ├── auth.js              # Authentication routes
│   ├── users.js             # User management routes
│   ├── posts.js             # Posts/content routes
│   ├── jobs.js              # Job listing routes
│   ├── modules.js           # Module management routes
│   ├── roles.js             # Role management routes
│   ├── permissions.js       # Permission management routes
│   └── documents.js         # Document upload/management routes
├── database/
│   └── schema.sql           # Database schema
├── docs/
│   ├── modules-api.md       # Modules API documentation
│   ├── permissions-api.md   # Permissions API documentation
│   └── documents-api.md     # Documents API documentation
├── public/
│   └── uploads/
│       └── documents/       # Uploaded document files
├── .env.example             # Environment variables template
├── .gitignore              # Git ignore rules
├── package.json            # Project dependencies
├── server.js               # Main server file
└── README.md              # Project documentation
```

## 🔒 Security Features

- **Helmet**: Security headers
- **CORS**: Cross-origin resource sharing
- **Rate Limiting**: Request rate limiting
- **JWT**: JSON Web Token authentication
- **Bcrypt**: Password hashing
- **Input Validation**: Request data validation
- **SQL Injection Protection**: Parameterized queries

## 🎯 User Roles

- **User**: Regular users who can apply for jobs and read content
- **Employer**: Can post and manage job listings
- **Admin**: Full access to all features and user management

## 📊 Database Schema

The application uses PostgreSQL with the following main tables:
- `users` - User accounts and profiles
- `posts` - Blog posts and career articles
- `jobs` - Job listings
- `job_applications` - Job applications (future feature)
- `modules` - System modules with permission-based access control
- `roles` - User roles defining access levels
- `permissions` - Permission mappings between roles and modules
- `documents` - File documents with metadata and upload functionality

## 🚀 Deployment

1. **Environment Setup**
   - Set NODE_ENV to 'production'
   - Configure production database
   - Set secure JWT secret

2. **Database**
   - Create production database
   - Run schema.sql
   - Set up database backups

3. **Server**
   - Use process manager (PM2, Docker)
   - Set up reverse proxy (Nginx)
   - Configure SSL certificates

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the ISC License.

## 🔧 Scripts

- `npm start` - Start production server
- `npm run dev` - Start development server with nodemon
- `npm test` - Run tests (to be implemented)

## 🐛 Troubleshooting

### Common Issues

1. **Database Connection Error**
   - Check PostgreSQL is running
   - Verify database credentials in .env
   - Ensure database exists

2. **Port Already in Use**
   - Change PORT in .env file
   - Kill process using the port

3. **JWT Token Issues**
   - Check JWT_SECRET is set
   - Verify token format in requests

## 📞 Support

For support, email umangkheni@example.com or create an issue in the repository.
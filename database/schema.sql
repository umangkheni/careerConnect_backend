-- CareerConnect Database Schema
-- Run this script in your PostgreSQL database to set up the required tables

-- Create database (run this separately as a superuser)
-- CREATE DATABASE career_connect;

-- Connect to the career_connect database before running the rest

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create users table
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    role VARCHAR(20) DEFAULT 'user' CHECK (role IN ('user', 'employer', 'admin')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create posts table
CREATE TABLE IF NOT EXISTS posts (
    id SERIAL PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    content TEXT NOT NULL,
    category VARCHAR(50) NOT NULL,
    tags JSON DEFAULT '[]',
    featured BOOLEAN DEFAULT FALSE,
    author_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create jobs table
CREATE TABLE IF NOT EXISTS jobs (
    id SERIAL PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    category VARCHAR(50) NOT NULL,
    location VARCHAR(100) NOT NULL,
    job_type VARCHAR(20) NOT NULL CHECK (job_type IN ('full-time', 'part-time', 'contract', 'internship', 'remote')),
    salary_min INTEGER,
    salary_max INTEGER,
    requirements JSON DEFAULT '[]',
    benefits JSON DEFAULT '[]',
    is_active BOOLEAN DEFAULT TRUE,
    application_deadline DATE,
    employer_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create job applications table
CREATE TABLE IF NOT EXISTS job_applications (
    id SERIAL PRIMARY KEY,
    job_id INTEGER REFERENCES jobs(id) ON DELETE CASCADE,
    applicant_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    cover_letter TEXT,
    resume_url VARCHAR(255),
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'accepted', 'rejected')),
    applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(job_id, applicant_id)
);

-- Create modules table
CREATE TABLE IF NOT EXISTS modules (
    code UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    url VARCHAR(500),
    rights TEXT[] DEFAULT '{}' CHECK (rights <@ ARRAY['read', 'create', 'update', 'delete', 'all']),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    is_active BOOLEAN DEFAULT TRUE NOT NULL
);

-- Create roles table
CREATE TABLE IF NOT EXISTS roles (
    code UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    is_active BOOLEAN DEFAULT TRUE NOT NULL
);

-- Create permissions table
CREATE TABLE IF NOT EXISTS permissions (
    code UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    role_code UUID NOT NULL REFERENCES roles(code) ON DELETE CASCADE,
    module_code UUID NOT NULL REFERENCES modules(code) ON DELETE CASCADE,
    rights TEXT[] DEFAULT '{}' CHECK (rights <@ ARRAY['read', 'create', 'update', 'delete', 'all']),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    UNIQUE(role_code, module_code)
);

-- Create documents table
CREATE TABLE IF NOT EXISTS documents (
    code UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    path VARCHAR(500) NOT NULL,
    type VARCHAR(100) NOT NULL,
    alt VARCHAR(255),
    original_name VARCHAR(255),
    file_size INTEGER,
    mime_type VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    is_active BOOLEAN DEFAULT TRUE NOT NULL
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_posts_author ON posts(author_id);
CREATE INDEX IF NOT EXISTS idx_posts_category ON posts(category);
CREATE INDEX IF NOT EXISTS idx_posts_created ON posts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_jobs_employer ON jobs(employer_id);
CREATE INDEX IF NOT EXISTS idx_jobs_category ON jobs(category);
CREATE INDEX IF NOT EXISTS idx_jobs_location ON jobs(location);
CREATE INDEX IF NOT EXISTS idx_jobs_type ON jobs(job_type);
CREATE INDEX IF NOT EXISTS idx_jobs_active ON jobs(is_active);
CREATE INDEX IF NOT EXISTS idx_jobs_created ON jobs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_applications_job ON job_applications(job_id);
CREATE INDEX IF NOT EXISTS idx_applications_applicant ON job_applications(applicant_id);
CREATE INDEX IF NOT EXISTS idx_modules_name ON modules(name);
CREATE INDEX IF NOT EXISTS idx_modules_active ON modules(is_active);
CREATE INDEX IF NOT EXISTS idx_modules_created ON modules(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_roles_name ON roles(name);
CREATE INDEX IF NOT EXISTS idx_roles_active ON roles(is_active);
CREATE INDEX IF NOT EXISTS idx_roles_created ON roles(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_permissions_role ON permissions(role_code);
CREATE INDEX IF NOT EXISTS idx_permissions_module ON permissions(module_code);
CREATE INDEX IF NOT EXISTS idx_permissions_active ON permissions(is_active);
CREATE INDEX IF NOT EXISTS idx_permissions_created ON permissions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_documents_type ON documents(type);
CREATE INDEX IF NOT EXISTS idx_documents_active ON documents(is_active);
CREATE INDEX IF NOT EXISTS idx_documents_created ON documents(created_at DESC);

-- Create trigger function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers to automatically update updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_posts_updated_at BEFORE UPDATE ON posts
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_jobs_updated_at BEFORE UPDATE ON jobs
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_applications_updated_at BEFORE UPDATE ON job_applications
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_modules_updated_at BEFORE UPDATE ON modules
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_roles_updated_at BEFORE UPDATE ON roles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_permissions_updated_at BEFORE UPDATE ON permissions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_documents_updated_at BEFORE UPDATE ON documents
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert sample data (optional)
-- Sample admin user (password: admin123)
INSERT INTO users (username, email, password, full_name, role) VALUES 
('admin', 'admin@careerconnect.com', '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewfZv0oLG0RnZ5.q', 'System Administrator', 'admin')
ON CONFLICT (email) DO NOTHING;

-- Sample employer user (password: employer123)
INSERT INTO users (username, email, password, full_name, role) VALUES 
('techcorp', 'hr@techcorp.com', '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewfZv0oLG0RnZ5.q', 'TechCorp HR', 'employer')
ON CONFLICT (email) DO NOTHING;

-- Sample regular user (password: user123)
INSERT INTO users (username, email, password, full_name, role) VALUES 
('johndoe', 'john@example.com', '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewfZv0oLG0RnZ5.q', 'John Doe', 'user')
ON CONFLICT (email) DO NOTHING;

-- Sample posts
INSERT INTO posts (title, content, category, tags, author_id) VALUES 
('How to Ace Your Tech Interview', 'Here are some tips for succeeding in technical interviews...', 'career-tips', '["interview", "tech", "career"]', 1),
('Top Programming Languages in 2024', 'These programming languages are in high demand...', 'technology', '["programming", "career", "tech"]', 1),
('Remote Work Best Practices', 'Working remotely effectively requires...', 'remote-work', '["remote", "productivity", "work"]', 1)
ON CONFLICT DO NOTHING;

-- Sample jobs
INSERT INTO jobs (title, description, category, location, job_type, salary_min, salary_max, requirements, benefits, employer_id) VALUES 
('Senior Full Stack Developer', 'We are looking for an experienced full stack developer...', 'technology', 'San Francisco, CA', 'full-time', 120000, 180000, '["React", "Node.js", "PostgreSQL", "5+ years experience"]', '["Health Insurance", "401k", "Flexible Hours"]', 2),
('Frontend Developer Intern', 'Great opportunity for students to gain experience...', 'technology', 'Remote', 'internship', 20, 25, '["HTML", "CSS", "JavaScript", "React basics"]', '["Mentorship", "Learning Budget"]', 2),
('Product Manager', 'Lead product development and strategy...', 'management', 'New York, NY', 'full-time', 100000, 150000, '["Product Management", "Agile", "3+ years experience"]', '["Stock Options", "Health Insurance", "PTO"]', 2)
ON CONFLICT DO NOTHING;

-- Sample modules
INSERT INTO modules (name, url, rights) VALUES 
('User Management', '/admin/users', ARRAY['read', 'create', 'update', 'delete']),
('Job Listings', '/admin/jobs', ARRAY['read', 'create', 'update']),
('Content Management', '/admin/posts', ARRAY['all']),
('Reports', '/admin/reports', ARRAY['read'])
ON CONFLICT DO NOTHING;

-- Sample roles
INSERT INTO roles (name, description) VALUES 
('Super Admin', 'Full system access with all permissions'),
('Admin', 'Administrative access with most permissions'),
('Manager', 'Management level access with limited permissions'),
('User', 'Basic user access with read-only permissions')
ON CONFLICT (name) DO NOTHING;

-- Sample permissions (linking roles and modules)
WITH role_codes AS (
    SELECT code, name FROM roles WHERE name IN ('Super Admin', 'Admin', 'Manager', 'User')
),
module_codes AS (
    SELECT code, name FROM modules WHERE name IN ('User Management', 'Job Listings', 'Content Management', 'Reports')
)
INSERT INTO permissions (role_code, module_code, rights) 
SELECT 
    r.code,
    m.code,
    CASE 
        WHEN r.name = 'Super Admin' THEN ARRAY['all']
        WHEN r.name = 'Admin' AND m.name = 'User Management' THEN ARRAY['read', 'create', 'update']
        WHEN r.name = 'Admin' AND m.name = 'Job Listings' THEN ARRAY['all']
        WHEN r.name = 'Admin' AND m.name = 'Content Management' THEN ARRAY['read', 'create', 'update']
        WHEN r.name = 'Admin' AND m.name = 'Reports' THEN ARRAY['read']
        WHEN r.name = 'Manager' AND m.name = 'Job Listings' THEN ARRAY['read', 'create', 'update']
        WHEN r.name = 'Manager' AND m.name = 'Reports' THEN ARRAY['read']
        WHEN r.name = 'User' AND m.name = 'Reports' THEN ARRAY['read']
        ELSE ARRAY['read']
    END
FROM role_codes r
CROSS JOIN module_codes m
WHERE NOT (
    (r.name = 'Manager' AND m.name IN ('User Management', 'Content Management')) OR
    (r.name = 'User' AND m.name IN ('User Management', 'Job Listings', 'Content Management'))
)
ON CONFLICT (role_code, module_code) DO NOTHING;

-- Sample documents
INSERT INTO documents (path, type, alt, original_name, file_size, mime_type) VALUES 
('uploads/documents/sample-resume.pdf', 'resume', 'Sample resume document', 'john_doe_resume.pdf', 245760, 'application/pdf'),
('uploads/documents/company-logo.png', 'logo', 'Company logo image', 'logo.png', 15360, 'image/png'),
('uploads/documents/contract-template.pdf', 'contract', 'Employment contract template', 'contract_template.pdf', 102400, 'application/pdf')
ON CONFLICT DO NOTHING;

-- Create a view for job listings with employer information
CREATE OR REPLACE VIEW job_listings AS
SELECT 
    j.id,
    j.title,
    j.description,
    j.category,
    j.location,
    j.job_type,
    j.salary_min,
    j.salary_max,
    j.requirements,
    j.benefits,
    j.is_active,
    j.application_deadline,
    j.created_at,
    j.updated_at,
    u.username as employer_username,
    u.full_name as employer_name
FROM jobs j
JOIN users u ON j.employer_id = u.id
WHERE j.is_active = true;

-- Create a view for post listings with author information
CREATE OR REPLACE VIEW post_listings AS
SELECT 
    p.id,
    p.title,
    p.content,
    p.category,
    p.tags,
    p.featured,
    p.created_at,
    p.updated_at,
    u.username as author_username,
    u.full_name as author_name
FROM posts p
JOIN users u ON p.author_id = u.id;

COMMENT ON TABLE users IS 'User accounts for the CareerConnect platform';
COMMENT ON TABLE posts IS 'Blog posts and articles about career development';
COMMENT ON TABLE jobs IS 'Job listings posted by employers';
COMMENT ON TABLE job_applications IS 'Applications submitted by users for job listings';
COMMENT ON TABLE modules IS 'System modules with permission-based access control';
COMMENT ON TABLE roles IS 'User roles defining access levels and permissions';
COMMENT ON TABLE permissions IS 'Permission mappings between roles and modules';
COMMENT ON TABLE documents IS 'File documents stored in the system with metadata';

COMMENT ON COLUMN users.role IS 'User role: user (job seeker), employer (can post jobs), admin (full access)';
COMMENT ON COLUMN jobs.job_type IS 'Type of employment: full-time, part-time, contract, internship, remote';
COMMENT ON COLUMN job_applications.status IS 'Application status: pending, reviewed, accepted, rejected';
COMMENT ON COLUMN modules.rights IS 'Access rights: read, create, update, delete, all';
COMMENT ON COLUMN permissions.rights IS 'Specific rights granted to role for this module: read, create, update, delete, all';
COMMENT ON COLUMN documents.type IS 'Document type: resume, logo, contract, image, pdf, etc.';
COMMENT ON COLUMN documents.path IS 'File system path where the document is stored';
COMMENT ON COLUMN documents.alt IS 'Alternative text for accessibility and description';
import { Pool } from 'pg';
import * as dotenv from 'dotenv';
import { DatabaseConfig } from '../types';

dotenv.config();

// Database configuration with type safety
const dbConfig: DatabaseConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME || 'career_connect',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '',
  max: 20, // Maximum number of clients in the pool
  idleTimeoutMillis: 30000, // Close idle clients after 30 seconds
  connectionTimeoutMillis: 2000, // Return an error after 2 seconds if connection could not be established
};

// Create a new pool instance for database connections
export const pool = new Pool(dbConfig);

// Test the database connection
export const testConnection = async (): Promise<void> => {
  try {
    const client = await pool.connect();
    console.log('✅ Database connected successfully');
    
    // Test query
    const result = await client.query('SELECT NOW()');
    console.log('📅 Database time:', result.rows[0]?.now);
    
    client.release();
  } catch (error) {
    const err = error as Error;
    console.error('❌ Database connection error:', err.message);
    console.error('🔧 Please check your database configuration in .env file');
  }
};

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n🔄 Shutting down gracefully...');
  await pool.end();
  console.log('📦 Database connection pool closed');
  process.exit(0);
});

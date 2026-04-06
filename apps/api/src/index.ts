/**
 * DACS API - Fastify Server Entry Point
 * 
 * Decentralized Academic Credentialing System
 * Backend REST API (Node.js + TypeScript)
 */

import Fastify, { FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import jwt from '@fastify/jwt';
import dotenv from 'dotenv';
import { credentialRoutes } from './routes/credentials.js';

// Load environment variables
dotenv.config();

const fastify = Fastify({
  logger: {
    level: 'info'
  }
});

// Authentication decorator
declare module 'fastify' {
  interface FastifyInstance {
    authenticate: (request: any, reply: any) => Promise<void>;
  }
}

// Start server
const start = async () => {
  try {
    // Register plugins
    await fastify.register(cors, {
      origin: true // Allow all origins in dev
    });

    await fastify.register(jwt, {
      secret: process.env.JWT_SECRET || 'default-secret-change-in-production'
    });

    // Decorator for authentication
    fastify.decorate('authenticate', async function (request: any, reply: any) {
      try {
        await request.jwtVerify();
      } catch (err) {
        reply.status(401).send({ error: 'Unauthorized' });
      }
    });

    // Health check endpoint
    fastify.get('/health', async () => {
      return { status: 'ok', timestamp: new Date().toISOString() };
    });

    // Root endpoint
    fastify.get('/', async () => {
      return {
        name: 'DACS API',
        version: '0.1.0',
        description: 'Decentralized Academic Credentialing System'
      };
    });

    // Example protected route
    fastify.get('/protected', {
      onRequest: [fastify.authenticate]
    }, async (request) => {
      return { message: 'You are authenticated!' };
    });

    // Register API routes
    await fastify.register(credentialRoutes, { prefix: '/v1' });

    const port = parseInt(process.env.PORT || '3001');
    const host = process.env.HOST || '0.0.0.0';
    
    await fastify.listen({ port, host });
    
    fastify.log.info(`Server listening on ${host}:${port}`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();
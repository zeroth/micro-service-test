# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a multi-tenant microservices backend using Express.js with OAuth2 authentication. The architecture consists of:

- **Gateway Service** (Port 4000): Entry point with OAuth2 authentication/authorization, user profiles, and tenant routing
- **Tenant1 Service** (Port 4001): Business resources for client1
- **Tenant2 Service** (Port 4002): Business resources for client2

## Architecture Principles

- Gateway determines tenant routing based on JWT token's tenant information
- Each tenant has its own PostgreSQL database
- Tenants are isolated - they don't know about each other's existence
- All external requests go through the gateway's `/api/*` endpoints

## Common Commands

All services run in Docker containers. No local npm installation required.

```bash
# Start all services
docker-compose up -d

# Start with logs
docker-compose up

# Stop all services
docker-compose down

# Rebuild and start services
docker-compose up --build

# View logs
docker-compose logs -f gateway
docker-compose logs -f tenant1
docker-compose logs -f tenant2

# Run tests in containers
docker-compose exec gateway npm test
docker-compose exec tenant1 npm test
docker-compose exec tenant2 npm test

# Run database migrations in containers
docker-compose exec gateway npm run migrate
docker-compose exec tenant1 npm run migrate
docker-compose exec tenant2 npm run migrate

# Access service shells for debugging
docker-compose exec gateway sh
docker-compose exec tenant1 sh
docker-compose exec tenant2 sh
```

## Key Implementation Details

- JWT tokens must include `tenantId` field for routing decisions
- Gateway forwards requests to appropriate tenant service based on authorization
- User and API client registration in gateway requires `tenantId` parameter
- Each service should have its own Dockerfile for containerization
- Use environment variables for database connections and service URLs

## Service Communication

- Tenant services know gateway exists but not other tenants
- Gateway proxies requests to tenant services internally
- Use HTTP for inter-service communication (can upgrade to gRPC if needed)
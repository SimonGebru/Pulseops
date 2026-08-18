# PulseOps

PulseOps is a monitoring and incident management platform for websites and APIs.

Users will be able to monitor endpoints, track uptime and response times, detect outages and view incidents through a dashboard.

## Tech Stack

### Frontend
- React
- TypeScript
- Vite

### Backend
- Node.js
- Express
- TypeScript

### Planned Infrastructure
- PostgreSQL
- Docker
- AWS
- Amazon SQS
- ECS / Fargate
- RDS
- CloudWatch
- GitHub Actions

## Project Structure

```text
apps/
  web/       React frontend
  api/       Node.js API
  worker/    Background monitoring worker

packages/
  shared/    Shared types and utilities

docs/
  Project documentation
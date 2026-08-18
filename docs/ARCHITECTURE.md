# PulseOps – Architecture

## Current Architecture

The first version of PulseOps consists of two applications:

```text
React Frontend
      |
      v
Node.js / Express API
The frontend communicates with the API through HTTP.
Current development services:
Web: http://localhost:5173
API: http://localhost:3000
The API currently exposes a health endpoint:
GET /health
Project Structure
apps/
  web/
  api/
  worker/

packages/
  shared/
Planned Architecture
As PulseOps develops, monitoring jobs will be separated from the main API.
Frontend
   |
   v
API
   |
   +---- PostgreSQL
   |
   v
Queue
   |
   v
Workers
   |
   v
External websites / APIs
The planned production infrastructure includes:
Docker
PostgreSQL
Amazon RDS
Amazon SQS
Amazon ECS / Fargate
Amazon CloudWatch
GitHub Actions
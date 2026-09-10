#!/usr/bin/env bash
set -e

REGION="eu-north-1"
CLUSTER="pulseops-cluster"
DB_INSTANCE="database-1"

echo "Stopping PulseOps ECS services..."

aws ecs update-service \
  --cluster "$CLUSTER" \
  --service pulseops-api-service \
  --desired-count 0 \
  --region "$REGION" \
  >/dev/null

aws ecs update-service \
  --cluster "$CLUSTER" \
  --service pulseops-worker-service \
  --desired-count 0 \
  --region "$REGION" \
  >/dev/null

echo "Waiting for ECS tasks to stop..."

aws ecs wait services-stable \
  --cluster "$CLUSTER" \
  --services pulseops-api-service pulseops-worker-service \
  --region "$REGION"

echo "Stopping PulseOps RDS database..."

aws rds stop-db-instance \
  --db-instance-identifier "$DB_INSTANCE" \
  --region "$REGION" \
  >/dev/null

echo "PulseOps is going to sleep."
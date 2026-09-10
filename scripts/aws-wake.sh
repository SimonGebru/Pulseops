#!/usr/bin/env bash
set -e

REGION="eu-north-1"
CLUSTER="pulseops-cluster"
DB_INSTANCE="database-1"

echo "Starting PulseOps RDS database..."

aws rds start-db-instance \
  --db-instance-identifier "$DB_INSTANCE" \
  --region "$REGION" \
  >/dev/null

echo "Waiting for RDS to become available..."

aws rds wait db-instance-available \
  --db-instance-identifier "$DB_INSTANCE" \
  --region "$REGION"

echo "RDS is available."

echo "Starting PulseOps ECS services..."

aws ecs update-service \
  --cluster "$CLUSTER" \
  --service pulseops-api-service \
  --desired-count 1 \
  --region "$REGION" \
  >/dev/null

aws ecs update-service \
  --cluster "$CLUSTER" \
  --service pulseops-worker-service \
  --desired-count 1 \
  --region "$REGION" \
  >/dev/null

echo "PulseOps is waking up."
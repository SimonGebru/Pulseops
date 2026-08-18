# PulseOps – Project Specification

## Overview

PulseOps is a monitoring platform for websites and APIs.

Users can create monitors for HTTP endpoints and PulseOps will automatically check whether those services are available and measure their response times.

## Core Features

### Authentication

Users will be able to:

- Register
- Log in
- Log out
- Access protected application routes

### Monitors

Users will be able to:

- Create monitors
- Edit monitors
- Pause monitors
- Delete monitors
- Manually trigger checks

Each monitor can contain information such as:

- Name
- URL
- HTTP method
- Check interval
- Timeout
- Expected HTTP status

### Monitoring

PulseOps will:

- Perform HTTP requests
- Measure response times
- Detect successful and failed checks
- Store monitoring history
- Calculate uptime

### Incidents

Repeated failed checks can create an incident.

When the monitored service recovers, the incident will automatically be resolved.

### Dashboard

Users will be able to view:

- Current system status
- Uptime
- Response times
- Monitoring history
- Incidents

## Future Features

- Notifications
- Public status pages
- Organization/team support
- AWS-based distributed workers
- Automated deployment
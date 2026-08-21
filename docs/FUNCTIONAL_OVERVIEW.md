# Functional Overview

## Authentication and access

- Public login and logout flows
- Authentication state initialization on application startup
- Protected dashboard routes
- Permission-aware navigation and actions

## Operations dashboard

- Readiness and resource summary cards
- Operational activity feed
- Consolidated access to roster and management modules

## Daily roster

- Navigate between roster dates
- Review officers by team and availability
- Assign officers to posts and shifts
- Allocate vehicles and support tools
- Edit shift details and squad assignments
- Review the daily roster in grid and table formats

## Personnel and organization

- Manage officers and import personnel data
- Manage teams and team membership views
- Configure master posts, checkpoints, and wards
- Manage application users

## Vehicles and support tools

- Track vehicles and operational availability
- Import and update fleet records
- Track support-tool inventory and statistics
- Assign equipment to operational checkpoints

## System configuration

- Manage shift templates
- Configure checkpoint tool requirements
- Maintain system-level settings used by roster workflows

## API integration

The frontend uses service adapters, TanStack Query hooks, and an Axios client generated from `openapi.json`. `npm run gen-api` attempts to refresh the contract from the live NestJS backend and uses the committed specification as an offline fallback.

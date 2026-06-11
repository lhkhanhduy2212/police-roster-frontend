# Database Seeding Instructions

## Overview

This seed file updates the database to:
1. Create/update the "Tổ Trực Ban" team (Code: `TEAM_DUTY`)
2. Link the "Trực Ban" master post to this new team
3. Verify that "Đơn Vị" team (Code: `TEAM_UNIT`) exists for "Trực Đơn Vị" post

## Prerequisites

- Backend repository with Prisma setup
- Database connection configured
- Prisma client generated

## Installation

1. Copy `seed.ts` to your backend repository's `prisma/` directory
2. Ensure your `package.json` has a seed script:

```json
{
  "prisma": {
    "seed": "ts-node prisma/seed.ts"
  }
}
```

Or if using tsx:

```json
{
  "prisma": {
    "seed": "tsx prisma/seed.ts"
  }
}
```

## Running the Seed

```bash
# Using Prisma CLI
npx prisma db seed

# Or directly with ts-node/tsx
npx ts-node prisma/seed.ts
# or
npx tsx prisma/seed.ts
```

## What It Does

### 1. Creates/Updates "Tổ Trực Ban" Team
- **Code**: `TEAM_DUTY`
- **Name**: "Tổ Trực Ban"
- **Description**: "Chuyên trách thường trực xử lý hành chính"

### 2. Verifies "Đơn Vị" Team Exists
- **Code**: `TEAM_UNIT`
- **Name**: "Đơn Vị"
- Ensures it exists for "Trực Đơn Vị" post

### 3. Updates "Trực Ban" Master Post
- Finds post with code `POST_TRUC_BAN`
- Links it to `TEAM_DUTY` team
- Creates the post if it doesn't exist

### 4. Verifies "Trực Đơn Vị" Post
- Checks if `POST_TRUC_DON_VI` exists
- Ensures it's linked to `TEAM_UNIT`

## Verification

After running the seed, verify:

1. **API Check**: `GET /api/master-data/teams` should include "Tổ Trực Ban"
2. **Database Check**: Query the `Team` table for `code = 'TEAM_DUTY'`
3. **Post Check**: Query `MasterPost` where `code = 'POST_TRUC_BAN'` and verify `managingTeamId` points to `TEAM_DUTY`

## Notes

- The seed uses `upsert` operations, so it's safe to run multiple times
- Existing data will be updated, not duplicated
- The seed will create missing records if they don't exist


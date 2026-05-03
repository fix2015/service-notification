# service-notification

Reusable notification microservice with cursor-based pagination.

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Health check (no auth) |
| POST | `/send` | Create a notification |
| GET | `/user/:userId` | List notifications (cursor pagination) |
| GET | `/user/:userId/unread` | Get unread count |
| PATCH | `/:id/read` | Mark single notification as read |
| PATCH | `/user/:userId/read-all` | Mark all as read |
| DELETE | `/user/:userId` | Delete all notifications for user |

## Authentication

All endpoints (except `/health`) require `X-Service-Key` header.

## Create Notification

**POST /send**
```json
{
  "userId": "target-user-id",
  "actorId": "who-triggered-it",
  "type": "like",
  "data": { "mealId": "abc123" }
}
```

## List Notifications

**GET /user/:userId?limit=20&cursor=xxx**
```json
{
  "notifications": [...],
  "nextCursor": "next-id-or-null"
}
```

## Setup

```bash
cp .env.example .env
npm install
npx prisma migrate dev
npm run dev           # http://localhost:3022
```

## Docker

```bash
docker-compose up     # service + postgres on port 3022
```

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `PORT` | No | Server port (default: 3022) |
| `SERVICE_API_KEY` | Yes | API key for authentication |
| `DATABASE_URL` | Yes | PostgreSQL connection string |

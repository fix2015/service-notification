require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { PrismaClient } = require('@prisma/client');
const { serviceAuth } = require('./middleware/auth');

const prisma = new PrismaClient();
const app = express();
const PORT = process.env.PORT || 3022;

app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => res.json({ status: 'ok' }));

app.use(serviceAuth);

// POST /send — create a notification
app.post('/send', async (req, res, next) => {
  try {
    const { userId, actorId, type, data } = req.body;
    if (!userId || !actorId || !type) {
      return res.status(400).json({ error: 'userId, actorId, and type are required' });
    }
    // Don't notify yourself
    if (userId === actorId) return res.json({ skipped: true });

    const notification = await prisma.notification.create({
      data: { userId, actorId, type, data: data || {} },
    });
    res.status(201).json(notification);
  } catch (err) {
    next(err);
  }
});

// GET /user/:userId — list notifications with cursor pagination
app.get('/user/:userId', async (req, res, next) => {
  try {
    const limit = Math.min(parseInt(req.query.limit) || 20, 50);
    const cursor = req.query.cursor || null;

    const notifications = await prisma.notification.findMany({
      where: { userId: req.params.userId },
      orderBy: { createdAt: 'desc' },
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });

    const hasMore = notifications.length > limit;
    if (hasMore) notifications.pop();
    const nextCursor = hasMore ? notifications[notifications.length - 1].id : null;

    res.json({ notifications, nextCursor });
  } catch (err) {
    next(err);
  }
});

// GET /user/:userId/unread — unread count
app.get('/user/:userId/unread', async (req, res, next) => {
  try {
    const count = await prisma.notification.count({
      where: { userId: req.params.userId, read: false },
    });
    res.json({ count });
  } catch (err) {
    next(err);
  }
});

// PATCH /:id/read — mark single as read
app.patch('/:id/read', async (req, res, next) => {
  try {
    await prisma.notification.update({
      where: { id: req.params.id },
      data: { read: true },
    });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// PATCH /user/:userId/read-all — mark all as read
app.patch('/user/:userId/read-all', async (req, res, next) => {
  try {
    await prisma.notification.updateMany({
      where: { userId: req.params.userId, read: false },
      data: { read: true },
    });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// DELETE /user/:userId — delete all notifications for a user
app.delete('/user/:userId', async (req, res, next) => {
  try {
    await prisma.notification.deleteMany({ where: { userId: req.params.userId } });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: err.message });
});

app.listen(PORT, () => {
  console.log(`Notification service running on port ${PORT}`);
});

module.exports = app;

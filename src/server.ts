import express from 'express';
import { env } from './config/env';
import { connectDB } from './config/db';

const app = express();
app.use(express.json());

app.get('/', (_req, res) => {
  res.json({ success: true, message: 'EventHive API running' });
});

const start = async (): Promise<void> => {
  await connectDB();
  app.listen(env.PORT, () => {
    console.log(`Server: http://localhost:${env.PORT}`);
  });
};

start().catch((err) => {
  console.error('Failed to start:', err);
  process.exit(1);
});
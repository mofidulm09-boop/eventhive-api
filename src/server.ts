import app from './app';
import { env } from './config/env';
import { connectDB } from './config/db';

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

export default app;
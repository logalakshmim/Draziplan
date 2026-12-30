import app from './app.js';
import { connectDatabase } from './config/db.js';
import { env } from './config/env.js';

async function startServer() {
  try {
    await connectDatabase();

    // Optionally seed sample data when running an empty in-memory dev database
    if (env.useInMemoryDb) {
      const { seedDatabaseIfEmpty } = await import('./scripts/seed.js');
      await seedDatabaseIfEmpty();
    }

    app.listen(env.port, () => {
      console.log(`DarziPlan API server running on http://localhost:${env.port}`);
    });
  } catch (error) {
    console.error('Failed to start DarziPlan server:', error.message);
    process.exit(1);
  }
}

startServer();

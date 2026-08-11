import 'dotenv/config';
import { app } from './app.js';

// Fail fast on missing required environment variables so mis-configurations
// are caught at startup rather than at runtime during a real request.
if (!process.env.JWT_SECRET) {
  throw new Error('Missing required env var: JWT_SECRET');
}
if (!process.env.DATABASE_URL) {
  throw new Error('Missing required env var: DATABASE_URL');
}

const port = Number(process.env.PORT ?? 4000);

app.listen(port, () => console.log(`ERP API listening on :${port}`));

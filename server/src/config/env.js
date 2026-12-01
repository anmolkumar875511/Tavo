import 'dotenv/config';

const required = ['MONGO_URI', 'JWT_SECRET'];
const missing = required.filter((key) => !process.env[key]);
if (missing.length) {
  throw new Error(`Missing environment variables: ${missing.join(', ')}`);
}

export const env = Object.freeze({
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGO_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
  clientUrl: process.env.CLIENT_URL ?? 'http://localhost:5173',
  osrmUrl: process.env.OSRM_URL ?? 'https://router.project-osrm.org',
  openTripMapKey: process.env.OPENTRIPMAP_KEY ?? '',
  aipipeToken: process.env.AIPIPE_TOKEN ?? '',
  aipipeBaseUrl: process.env.AIPIPE_BASE_URL ?? 'https://aipipe.org/openrouter/v1',
  llmModel: process.env.LLM_MODEL ?? '',
  nominatimUrl: process.env.NOMINATIM_URL ?? 'https://nominatim.openstreetmap.org',
  nominatimUserAgent: process.env.NOMINATIM_USER_AGENT ?? 'Tavo/0.1 (hackathon travel planner)',
});

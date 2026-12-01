// Turns on places and the LLM. Import after setupEnv.js and before the service under test.
process.env.OPENTRIPMAP_KEY = 'places-key';
process.env.AIPIPE_TOKEN = 'llm-token';
process.env.LLM_MODEL = 'cheap-model';

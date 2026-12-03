// Import right after setupEnv.js, for tests that need the LLM to be "not set up".
// An empty value counts as set, so a real key in a local .env file cannot leak into the test.
process.env.AIPIPE_TOKEN = '';
process.env.LLM_MODEL = '';

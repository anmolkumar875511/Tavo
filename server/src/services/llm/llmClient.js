import { env } from '../../config/env.js';
import { AppError } from '../../utils/AppError.js';

// The only file that talks to the LLM (AI Pipe, OpenAI-compatible). The token never leaves the server.
export const isLlmConfigured = () => Boolean(env.aipipeToken && env.llmModel);

export const chat = async ({ messages, json = false, maxTokens = 700 }) => {
  const res = await fetch(`${env.aipipeBaseUrl}/chat/completions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.aipipeToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: env.llmModel,
      messages,
      max_tokens: maxTokens,
      temperature: 0.4,
      ...(json && { response_format: { type: 'json_object' } }),
    }),
    signal: AbortSignal.timeout(25_000),
  });
  if (!res.ok) throw new AppError(`LLM error ${res.status}`, 502);
  const data = await res.json();
  return data.choices?.[0]?.message?.content ?? '';
};

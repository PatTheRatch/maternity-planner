import Constants from 'expo-constants';

function getAnthropicApiKey() {
  const extra = Constants.expoConfig?.extra ?? Constants.manifest?.extra ?? Constants.manifest2?.extra;
  return (extra?.anthropicApiKey || process.env.EXPO_PUBLIC_ANTHROPIC_API_KEY || '').trim();
}

/**
 * Calls Anthropic Messages API. Requires EXPO_PUBLIC_ANTHROPIC_API_KEY in .env (see app.config.js).
 */
export async function fetchClaudeAdvice(prompt) {
  const apiKey = getAnthropicApiKey();
  if (!apiKey) {
    throw new Error(
      'Missing API key. Create a .env file in the project root with EXPO_PUBLIC_ANTHROPIC_API_KEY=your_key and restart Expo.'
    );
  }

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: 'claude-3-5-haiku-20241022',
      max_tokens: 2048,
      messages: [{ role: 'user', content: prompt }],
    }),
  });

  const raw = await res.text();
  if (!res.ok) {
    throw new Error(raw || `Request failed (${res.status})`);
  }

  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new Error(raw);
  }

  const block = data.content?.find((c) => c.type === 'text');
  return block?.text?.trim() || 'No response text returned.';
}

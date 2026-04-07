/* eslint-env node */
const appJson = require('./app.json');

/** Loads EXPO_PUBLIC_ANTHROPIC_API_KEY from .env for Claude “AI advice” on Summary. */
module.exports = {
  expo: {
    ...appJson.expo,
    extra: {
      ...(appJson.expo.extra || {}),
      anthropicApiKey: process.env.EXPO_PUBLIC_ANTHROPIC_API_KEY || '',
    },
  },
};

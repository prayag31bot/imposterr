// Keep shared branding in app.json; choose Android identity explicitly per build.
module.exports = ({ config }) => {
  const profile = process.env.EAS_BUILD_PROFILE || process.env.EXPO_PUBLIC_BUILD_PROFILE || 'preview';
  const profiles = {
    personal: { variant: 'private', package: 'com.prayag.imposter', override: '1' },
    preview: { variant: 'private', package: 'com.prayag.imposter', override: '0' },
    production: { variant: 'play', package: 'com.prayag.imposter.play', override: '0' },
  };
  if (!Object.hasOwn(profiles, profile)) throw new Error(`Unknown build profile: ${profile}`);
  const selected = profiles[profile];
  const publicProfile = process.env.EXPO_PUBLIC_BUILD_PROFILE || 'preview';
  const override = process.env.EXPO_PUBLIC_PREMIUM_OVERRIDE || '0';
  if (publicProfile !== profile || override !== selected.override ||
      (process.env.APP_VARIANT && process.env.APP_VARIANT !== selected.variant)) {
    throw new Error('Unsafe build configuration: profile, variant and premium override must match eas.json.');
  }
  // No EAS project association is added here.
  return { ...config, android: { ...config.android, package: selected.package } };
};

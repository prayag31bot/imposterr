// Public build metadata is bundled by Expo, not read from saved settings.
export function resolveDeveloperPremium(profile = 'preview', override = '0'): boolean {
  if (!['personal', 'preview', 'production'].includes(profile) ||
      override !== (profile === 'personal' ? '1' : '0')) {
    throw new Error('Unsafe developer premium configuration');
  }
  return profile === 'personal';
}

// Keep direct env references: Expo statically replaces EXPO_PUBLIC_* expressions.
export const DEVELOPER_PREMIUM_OVERRIDE = resolveDeveloperPremium(
  process.env.EXPO_PUBLIC_BUILD_PROFILE,
  process.env.EXPO_PUBLIC_PREMIUM_OVERRIDE,
);

export const hasPremiumAccess = (developerOverride: boolean, verifiedEntitlement: boolean): boolean =>
  developerOverride || verifiedEntitlement;

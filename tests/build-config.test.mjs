import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
const require = createRequire(import.meta.url);
const configure = require('../app.config.js');
const base = require('../app.json').expo;
const profiles = require('../eas.json').build;
const keys = ['EAS_BUILD_PROFILE', 'APP_VARIANT', 'EXPO_PUBLIC_BUILD_PROFILE', 'EXPO_PUBLIC_PREMIUM_OVERRIDE'];
const saved = { ...process.env };
function resolve(env) {
  for (const key of keys) delete process.env[key];
  Object.assign(process.env, env);
  return configure({ config: base });
}
try {
  assert.equal(resolve({}).android.package, 'com.prayag.imposter');
  for (const [profile, build] of Object.entries(profiles)) {
    const env = { ...build.env, EAS_BUILD_PROFILE: profile };
    const config = resolve(env);
    assert.equal(config.android.package, profile === 'production' ? 'com.prayag.imposter.play' : 'com.prayag.imposter');
    assert.equal(build.android.buildType, profile === 'production' ? 'app-bundle' : 'apk');
    assert.equal(build.env.EXPO_PUBLIC_PREMIUM_OVERRIDE, profile === 'personal' ? '1' : '0');
    assert.equal(config.icon, base.icon);
    assert.deepEqual(config.android.adaptiveIcon, base.android.adaptiveIcon);
    assert.equal(config.extra?.eas?.projectId, base.extra?.eas?.projectId);
    assert.equal(config.owner, base.owner);
    for (const bad of [
      { EXPO_PUBLIC_PREMIUM_OVERRIDE: profile === 'personal' ? '0' : '1' },
      { APP_VARIANT: profile === 'production' ? 'private' : 'play' },
      { EXPO_PUBLIC_BUILD_PROFILE: profile === 'personal' ? 'production' : 'personal' },
      { EXPO_PUBLIC_PREMIUM_OVERRIDE: 'true' },
    ]) assert.throws(() => resolve({ ...env, ...bad }), /Unsafe/);
    // Test the actual runtime module in a clean process for each bundle environment.
    const child = spawnSync(process.execPath, ['--input-type=module', '-e', `
      import assert from 'node:assert/strict';
      import { DEVELOPER_PREMIUM_OVERRIDE, hasPremiumAccess, resolveDeveloperPremium } from './src/buildConfig.ts';
      assert.equal(DEVELOPER_PREMIUM_OVERRIDE, ${profile === 'personal'});
      assert.equal(hasPremiumAccess(DEVELOPER_PREMIUM_OVERRIDE, false), ${profile === 'personal'});
      assert.equal(hasPremiumAccess(false, true), true);
      assert.equal(hasPremiumAccess(false, false), false);
      for (const p of ['preview', 'production', 'unknown']) assert.throws(() => resolveDeveloperPremium(p, '1'));
      assert.throws(() => resolveDeveloperPremium('personal', '0'));
    `], { env: { ...saved, ...env }, encoding: 'utf8' });
    assert.equal(child.status, 0, child.stderr);
    console.log(`ok  ${profile}: package, output, icons, override and runtime access`);
  }
  assert.throws(() => resolve({ EAS_BUILD_PROFILE: 'unknown' }), /Unknown/);
  const store = readFileSync(new URL('../src/store.tsx', import.meta.url), 'utf8');
  const screen = readFileSync(new URL('../src/screens/index.tsx', import.meta.url), 'utf8');
  assert.ok(!store.includes('d.premium'));
  assert.ok(!store.includes('setPremium'));
  assert.ok(store.includes('JSON.stringify({ s })'));
  assert.ok(!screen.includes('Premium test mode'));
  assert.ok(screen.includes('{DEVELOPER_PREMIUM_OVERRIDE &&'));
  console.log('ok  saved premium ignored; runtime test controls removed; developer label guarded');
} finally {
  for (const key of keys) {
    if (saved[key] === undefined) delete process.env[key];
    else process.env[key] = saved[key];
  }
}

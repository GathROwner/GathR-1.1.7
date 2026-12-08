const assert = require('node:assert/strict');
const test = require('node:test');
const { enableOptimizingRules } = require('./withAndroidReleaseOptimizer');

test('changes the default rules without removing project rules or touching debug settings', () => {
  const input = 'debug { debuggable true }\nrelease { proguardFiles getDefaultProguardFile("proguard-android.txt"), "proguard-rules.pro" }';
  const output = enableOptimizingRules(input);
  assert.equal(output, input.replace('proguard-android.txt', 'proguard-android-optimize.txt'));
  assert.equal(enableOptimizingRules(output), output);
});

test('fails closed when the generated template no longer matches', () => {
  assert.throws(() => enableOptimizingRules('release { }'), /Expected one/);
  assert.throws(() => enableOptimizingRules('getDefaultProguardFile("proguard-android.txt")\ngetDefaultProguardFile("proguard-android.txt")'), /Expected one/);
});

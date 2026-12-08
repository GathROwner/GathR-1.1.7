const { withAppBuildGradle } = require('@expo/config-plugins');

// Expo's Record converter discovers Kotlin properties/backing fields at runtime.
// The SDK's consumer rules keep Record implementations, but release optimization
// must also preserve their reflection machinery and Kotlin metadata. Build 15
// rejected LocationOptions and notification-action records without this boundary.
const EXPO_REFLECTION_RULES = [
  '-keepattributes Signature,InnerClasses,EnclosingMethod,*Annotation*',
  '-keep class kotlin.Metadata { *; }',
  '-keep class kotlin.reflect.** { *; }',
  '-keep class kotlin.jvm.internal.Reflection { *; }',
  '-keep class kotlin.jvm.internal.ReflectionFactory { *; }',
  '-keep interface expo.modules.kotlin.records.Record { *; }',
  '-keep class expo.modules.kotlin.records.** { *; }',
  '-keep class expo.modules.kotlin.allocators.** { *; }',
].join('\n');

// Expo SDK 54's template otherwise uses the legacy, non-optimizing rules file.
// Keep the project's own rules and dependency consumer rules in place.
function enableOptimizingRules(contents) {
  const legacy = /getDefaultProguardFile\((["'])proguard-android\.txt\1\)/g;
  const matches = [...contents.matchAll(legacy)];
  if (matches.length === 0 && /getDefaultProguardFile\((["'])proguard-android-optimize\.txt\1\)/.test(contents)) {
    return contents;
  }
  if (matches.length !== 1) {
    throw new Error('Expected one Android default ProGuard rules reference; review the native template before building.');
  }
  return contents.replace(legacy, 'getDefaultProguardFile("proguard-android-optimize.txt")');
}

function withAndroidReleaseOptimizer(config) {
  return withAppBuildGradle(config, (result) => {
    if (result.modResults.language !== 'groovy') {
      throw new Error('Android release optimizer requires a reviewed Groovy build.gradle template.');
    }
    result.modResults.contents = enableOptimizingRules(result.modResults.contents);
    return result;
  });
}

module.exports = withAndroidReleaseOptimizer;
module.exports.enableOptimizingRules = enableOptimizingRules;
module.exports.EXPO_REFLECTION_RULES = EXPO_REFLECTION_RULES;

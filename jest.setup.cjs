globalThis.IS_REACT_ACT_ENVIRONMENT = true

const handleUnhandledRejection = (reason) => {
  // eslint-disable-next-line no-console
  console.error('UnhandledRejection in tests:', reason)
}

const handleUncaughtException = (err) => {
  // eslint-disable-next-line no-console
  console.error('UncaughtException in tests:', err)
}

if (typeof process !== 'undefined' && process && process.on) {
  process.on('unhandledRejection', handleUnhandledRejection)
  process.on('uncaughtException', handleUncaughtException)
}

// No NativeAnimatedHelper automock yet — the fleet's usual `jest.mock('react-native/Libraries/
// Animated/NativeAnimatedHelper')` line targets a path RN 0.86 moved (now
// react-native/src/private/animated/NativeAnimatedHelper), so it fails to resolve here. Not
// needed yet either way: this suite is pure engine-logic tests, nothing renders an
// Animated-touching component. Add it back at the new path once a component test needs it.

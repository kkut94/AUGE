import { configure } from '@testing-library/react-native';

// Use the official in-memory AsyncStorage mock in tests.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

// The first router render on a cold Jest cache can take several seconds;
// give async queries (findBy*) room so tests aren't flaky.
configure({ asyncUtilTimeout: 10000 });
jest.setTimeout(30000);

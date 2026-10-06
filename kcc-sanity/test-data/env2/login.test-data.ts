export interface LoginTestData {
  username: string;
  password: string;
}

export function getLoginTestData(): LoginTestData {
  const username = process.env.TEST_USERNAME ?? '';
  const password = process.env.TEST_PASSWORD ?? '';

  if (!username || !password) {
    throw new Error('Missing TEST_USERNAME or TEST_PASSWORD. Provide credentials during prompt before running login flow.');
  }

  return { username, password };
}

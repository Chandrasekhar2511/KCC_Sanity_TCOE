import envRaw from '../test-data/env.json';
import products from '../test-data/products.json';
import { decrypt } from './crypto';

type UserMap = typeof envRaw.users;

function decryptPasswords(users: UserMap): UserMap {
  return Object.fromEntries(
    Object.entries(users).map(([key, user]) => [
      key,
      { ...user, password: decrypt(user.password) }
    ])
  ) as UserMap;
}

export const testData = {
  env: {
    ...envRaw,
    users: decryptPasswords(envRaw.users),
  },
  products,
};
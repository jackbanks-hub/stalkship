export type TempUser = {
  username: string;
  email: string;
  password: string;
};

export const TEMP_USERS: TempUser[] = [
  { username: "JackB", email: "jackb@local", password: "6815" },
  { username: "TestUser", email: "testuser@local", password: "Fish1" },
];

export function findUserByIdentifier(identifier: string): TempUser | undefined {
  const value = identifier.trim().toLowerCase();
  return TEMP_USERS.find(
    (u) => u.username.toLowerCase() === value || u.email.toLowerCase() === value
  );
}

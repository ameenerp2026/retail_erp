// The signing secret must come from the environment. There is deliberately no
// fallback: a secret written in source code lets anyone forge a token.
export const getJwtSecret = (): string => {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET is not set");
  return secret;
};

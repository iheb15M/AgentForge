import jwt from 'jsonwebtoken';

export function createAccessToken(
  subject: string,
  secretKey: string,
  expiresMinutes: number,
  algorithm: jwt.Algorithm,
): string {
  return jwt.sign({ sub: subject }, secretKey, {
    algorithm,
    expiresIn: `${expiresMinutes}m`,
  });
}

export function decodeSubject(token: string, secretKey: string, algorithm: jwt.Algorithm): string {
  const payload = jwt.verify(token, secretKey, { algorithms: [algorithm] });
  if (typeof payload === 'string' || typeof payload.sub !== 'string' || !payload.sub) {
    throw new jwt.JsonWebTokenError('Token subject is missing');
  }
  return payload.sub;
}

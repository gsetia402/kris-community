export function slugify(name: string) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function omitPassword(user: any) {
  if (!user) return user;
  const { passwordHash, ...rest } = user;
  return rest;
}

export function stringParam(value: unknown, fallback: string): string {
  if (Array.isArray(value)) {
    const first = value[0];
    return typeof first === 'string' ? first : fallback;
  }
  return typeof value === 'string' ? value : fallback;
}

export function singleString(value: unknown): string | undefined {
  if (Array.isArray(value)) {
    const first = value[0];
    return typeof first === 'string' ? first : undefined;
  }
  return typeof value === 'string' ? value : undefined;
}

export function paramId(req: { params: Record<string, unknown> }, name: string): string {
  const value = req.params[name];
  if (Array.isArray(value)) {
    const first = value[0];
    if (typeof first === 'string') return first;
  }
  if (typeof value === 'string') return value;
  throw new Error(`Missing route parameter: ${name}`);
}

export const publicUserSelect = {
  id: true,
  email: true,
  name: true,
  handle: true,
  bio: true,
  avatarUrl: true,
  gender: true,
  phone: true,
  city: true,
  latitude: true,
  longitude: true,
  createdAt: true,
  updatedAt: true,
} as const;

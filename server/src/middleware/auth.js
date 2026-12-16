import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return res.status(401).json({ message: 'Сначала войдите в аккаунт' });

    const payload = jwt.verify(token, process.env.JWT_SECRET || 'development_only_secret');
    const user = await User.findById(payload.sub);
    if (!user) return res.status(401).json({ message: 'Пользователь не найден' });
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ message: 'Сессия истекла. Войдите снова.' });
  }
}

export function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ message: 'Эта операция доступна только администратору' });
  }
  next();
}

export function makeToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), role: user.role },
    process.env.JWT_SECRET || 'development_only_secret',
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

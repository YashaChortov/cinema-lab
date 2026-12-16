export function notFound(req, res) {
  res.status(404).json({ message: `Маршрут ${req.method} ${req.originalUrl} не найден` });
}

export function errorHandler(error, req, res, next) {
  console.error(error);
  if (error?.name === 'ValidationError') {
    return res.status(400).json({ message: Object.values(error.errors).map((item) => item.message).join('. ') });
  }
  if (error?.code === 11000) {
    return res.status(409).json({ message: 'Такая запись уже существует' });
  }
  if (error?.name === 'CastError') {
    return res.status(400).json({ message: 'Некорректный идентификатор записи' });
  }
  const status = error.status || 500;
  res.status(status).json({ message: error.message || 'Внутренняя ошибка сервера' });
}

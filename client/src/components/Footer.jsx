import { Film, MapPin, Clock3 } from 'lucide-react';
import { getTimeZone } from '../api';

export default function Footer() {
  const now = new Date();
  const localDate = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'long', timeStyle: 'short' }).format(now);
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div>
          <div className="brand footer-brand"><span className="brand-mark"><Film size={18} /></span> NOIR<span className="brand-dot">.</span></div>
          <p>Кино начинается с выбора.</p>
        </div>
        <div className="footer-meta">
          <span><MapPin size={15} /> Часовой пояс: {getTimeZone()}</span>
          <span><Clock3 size={15} /> {localDate}</span>
          <span>Дата и время отображаются по настройкам вашего устройства.</span>
        </div>
        <div className="footer-copy">© {now.getFullYear()} NOIR Cinema<br />Учебный проект · ЛР 4 · Вариант 12</div>
      </div>
    </footer>
  );
}

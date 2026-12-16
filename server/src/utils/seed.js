import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';
import Movie from '../models/Movie.js';
import Showtime from '../models/Showtime.js';

const moviesData = [
  {
    title: 'Дюна: Часть вторая', originalTitle: 'Dune: Part Two', year: 2024, duration: 166,
    genre: ['Фантастика', 'Приключения', 'Драма'], rating: 8.5, ageLimit: '12+',
    description: 'Пол Атрейдес объединяется с фременами и отправляется навстречу судьбе. Масштабная история о выборе, власти и цене пророчества.',
    cast: ['Тимоти Шаламе', 'Зендея', 'Ребекка Фергюсон'],
    posterUrl: 'https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?auto=format&fit=crop&w=700&q=85'
  },
  {
    title: 'Интерстеллар', originalTitle: 'Interstellar', year: 2014, duration: 169,
    genre: ['Фантастика', 'Драма', 'Приключения'], rating: 8.7, ageLimit: '12+',
    description: 'Команда исследователей отправляется за пределы Солнечной системы в поисках нового дома для человечества. Фильм о времени, семье и надежде.',
    cast: ['Мэттью Макконахи', 'Энн Хэтэуэй', 'Джессика Честейн'],
    posterUrl: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=700&q=85'
  },
  {
    title: 'Начало', originalTitle: 'Inception', year: 2010, duration: 148,
    genre: ['Фантастика', 'Боевик', 'Триллер'], rating: 8.3, ageLimit: '12+',
    description: 'Профессионал проникает в сны людей, чтобы извлекать секреты. На этот раз ему предстоит выполнить почти невозможную задачу — внедрить идею.',
    cast: ['Леонардо ДиКаприо', 'Джозеф Гордон-Левитт', 'Эллиот Пейдж'],
    posterUrl: 'https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=700&q=85'
  },
  {
    title: 'Бегущий по лезвию 2049', originalTitle: 'Blade Runner 2049', year: 2017, duration: 164,
    genre: ['Фантастика', 'Драма', 'Триллер'], rating: 8.0, ageLimit: '18+',
    description: 'Офицер полиции раскрывает секрет, способный изменить устройство общества. Медитативная фантастика о памяти, человечности и идентичности.',
    cast: ['Райан Гослинг', 'Харрисон Форд', 'Ана де Армас'],
    posterUrl: 'https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=700&q=85'
  },
  {
    title: 'Оппенгеймер', originalTitle: 'Oppenheimer', year: 2023, duration: 180,
    genre: ['Драма', 'История', 'Биография'], rating: 8.3, ageLimit: '16+',
    description: 'История физика Роберта Оппенгеймера и научной команды, чья работа изменила ход истории. Напряжённая драма о научной ответственности.',
    cast: ['Киллиан Мёрфи', 'Эмили Блант', 'Роберт Дауни-мл.'],
    posterUrl: 'https://images.unsplash.com/photo-1534796636912-3b95b3ab5986?auto=format&fit=crop&w=700&q=85'
  },
  {
    title: 'Дэдпул и Росомаха', originalTitle: 'Deadpool & Wolverine', year: 2024, duration: 127,
    genre: ['Боевик', 'Комедия', 'Фантастика'], rating: 7.6, ageLimit: '18+',
    description: 'Неожиданный дуэт отправляется в безумное путешествие сквозь измерения. Экшен, самоирония и динамичный комиксный аттракцион.',
    cast: ['Райан Рейнольдс', 'Хью Джекман', 'Эмма Коррин'],
    posterUrl: 'https://images.unsplash.com/photo-1509347528160-9a9e33742cdb?auto=format&fit=crop&w=700&q=85'
  },
  {
    title: 'Достать ножи', originalTitle: 'Knives Out', year: 2019, duration: 130,
    genre: ['Детектив', 'Комедия', 'Драма'], rating: 7.9, ageLimit: '16+',
    description: 'После загадочной смерти известного писателя детектив допрашивает каждого члена необычной семьи. У каждого есть мотив и секрет.',
    cast: ['Дэниел Крейг', 'Ана де Армас', 'Крис Эванс'],
    posterUrl: 'https://images.unsplash.com/photo-1509248961158-e54f6934749c?auto=format&fit=crop&w=700&q=85'
  },
  {
    title: 'Джон Уик 4', originalTitle: 'John Wick: Chapter 4', year: 2023, duration: 169,
    genre: ['Боевик', 'Триллер'], rating: 7.7, ageLimit: '18+',
    description: 'Джон Уик ищет способ обрести свободу и сталкивается с новыми противниками. Хореографический экшен и масштабное приключение.',
    cast: ['Киану Ривз', 'Донни Йен', 'Билл Скарсгард'],
    posterUrl: 'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=700&q=85'
  },
  {
    title: 'Человек-паук: Паутина вселенных', originalTitle: 'Spider-Man: Across the Spider-Verse', year: 2023, duration: 140,
    genre: ['Анимация', 'Фантастика', 'Приключения'], rating: 8.6, ageLimit: '6+',
    description: 'Майлз Моралес отправляется в мультивселенную и встречает команду Людей-пауков. История о дружбе, семье и собственном пути.',
    cast: ['Шамейк Мур', 'Хейли Стайнфелд', 'Брайан Тайри Генри'],
    posterUrl: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=700&q=85'
  },
  {
    title: 'Побег из Шоушенка', originalTitle: 'The Shawshank Redemption', year: 1994, duration: 142,
    genre: ['Драма'], rating: 9.1, ageLimit: '16+',
    description: 'Банкир, осуждённый за преступление, которого не совершал, пытается сохранить достоинство и надежду в тюремных стенах.',
    cast: ['Тим Роббинс', 'Морган Фриман', 'Боб Гантон'],
    posterUrl: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=700&q=85'
  },
  {
    title: 'Гран Туризмо', originalTitle: 'Gran Turismo', year: 2023, duration: 134,
    genre: ['Драма', 'Спорт', 'Боевик'], rating: 7.1, ageLimit: '12+',
    description: 'Игрок в гоночный симулятор получает шанс стать настоящим пилотом. Основанная на реальных событиях история о тренировках и характере.',
    cast: ['Арчи Мадекве', 'Дэвид Харбор', 'Орландо Блум'],
    posterUrl: 'https://images.unsplash.com/photo-1503736334956-4c8f8e92946d?auto=format&fit=crop&w=700&q=85'
  },
  {
    title: 'Безумный Макс: Дорога ярости', originalTitle: 'Mad Max: Fury Road', year: 2015, duration: 120,
    genre: ['Боевик', 'Фантастика', 'Приключения'], rating: 8.1, ageLimit: '16+',
    description: 'В постапокалиптической пустыне группа беглецов бросает вызов жестокому диктатору. Практические трюки и непрерывный драйв.',
    cast: ['Том Харди', 'Шарлиз Терон', 'Николас Холт'],
    posterUrl: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=700&q=85'
  }
];

async function seed() {
  await connectDB();
  const savedMovies = [];
  for (const data of moviesData) {
    const movie = await Movie.findOneAndUpdate(
      { title: data.title },
      { $setOnInsert: data },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
    savedMovies.push(movie);
  }

  let createdShowtimes = 0;
  const start = new Date();
  for (let day = 1; day <= 3; day += 1) {
    for (let i = 0; i < savedMovies.length; i += 1) {
      const startsAt = new Date(start);
      startsAt.setDate(start.getDate() + day);
      startsAt.setHours(12 + (i % 3) * 3, (i % 2) * 30, 0, 0);
      const existing = await Showtime.findOne({ movie: savedMovies[i]._id, startsAt });
      if (!existing) {
        await Showtime.create({
          movie: savedMovies[i]._id,
          startsAt,
          hall: `Зал ${(i % 4) + 1}`,
          price: 12 + (i % 3) * 2,
          seatsTotal: 40,
          format: i % 4 === 0 ? 'IMAX' : i % 3 === 0 ? '3D' : '2D',
          language: i % 2 === 0 ? 'Русский' : 'Оригинал + субтитры'
        });
        createdShowtimes += 1;
      }
    }
  }

  const adminEmail = (process.env.DEMO_ADMIN_EMAIL || 'admin@cinema.local').toLowerCase();
  const adminPassword = process.env.DEMO_ADMIN_PASSWORD || 'Cinema123!';
  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    admin = await User.create({
      name: 'Администратор кинотеатра',
      email: adminEmail,
      passwordHash: await bcrypt.hash(adminPassword, 12),
      role: 'admin'
    });
  } else {
    admin.role = 'admin';
    admin.passwordHash = await bcrypt.hash(adminPassword, 12);
    await admin.save();
  }

  console.log(`Seed complete: ${savedMovies.length} films, ${createdShowtimes} new showtimes.`);
  console.log(`Demo admin: ${adminEmail} / ${adminPassword}`);
}

seed()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });

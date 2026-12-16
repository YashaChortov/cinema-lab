import { Router } from 'express';
import multer from 'multer';
import Movie from '../models/Movie.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => file.mimetype.startsWith('image/') ? cb(null, true) : cb(new Error('Выберите изображение JPG, PNG или WEBP'))
});

const likelihoodScore = {
  UNKNOWN: null,
  VERY_UNLIKELY: 0.05,
  UNLIKELY: 0.2,
  POSSIBLE: 0.5,
  LIKELY: 0.8,
  VERY_LIKELY: 1
};

const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';

// Единая функция для текстовых и мультимодальных запросов Gemini.
// Ключ хранится только в server/.env и никогда не отправляется в браузер.
async function callGemini({ prompt, systemInstruction, image }) {
  if (!process.env.GEMINI_API_KEY) throw new Error('Не настроен GEMINI_API_KEY в server/.env');

  const parts = [{ text: prompt }];
  if (image) {
    parts.push({
      inlineData: {
        mimeType: image.mimetype,
        data: image.buffer.toString('base64')
      }
    });
  }

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent`,
    {
      method: 'POST',
      headers: {
        'x-goog-api-key': process.env.GEMINI_API_KEY,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemInstruction }] },
        contents: [{ role: 'user', parts }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.4 }
      })
    }
  );

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = payload.error?.message || `HTTP ${response.status}`;
    if (response.status === 403) throw new Error(`Gemini API отказал в доступе: ${detail}. Проверьте доступность Free Tier для проекта в Google AI Studio.`);
    if (response.status === 429) throw new Error(`Превышен бесплатный лимит Gemini API: ${detail}. Попробуйте позже.`);
    throw new Error(`Gemini API: ${detail}`);
  }

  const text = payload.candidates?.[0]?.content?.parts?.map((part) => part.text || '').join('') || '';
  if (!text) throw new Error('Gemini вернул пустой ответ. Попробуйте ещё раз.');
  try {
    return JSON.parse(text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, ''));
  } catch {
    throw new Error('Gemini вернул ответ в неожиданном формате. Повторите запрос.');
  }
}

async function analyzeVisibleExpressionWithGemini(file) {
  return callGemini({
    image: file,
    systemInstruction: 'Ты осторожный анализатор изображения. Описывай только видимые мимические признаки, не утверждай, что знаешь внутреннее состояние человека. Верни JSON: {"faceDetected":true,"emotions":{"joy":0,"sorrow":0,"anger":0,"surprise":0},"dominantEmotion":"joy","explanation":"краткое описание"}. Все оценки — числа от 0 до 100. Если лицо не обнаружено, faceDetected=false, emotions=null и объясни это.',
    prompt: 'Определи, есть ли на фотографии лицо. Если есть, приблизительно оцени видимые признаки радости, грусти, злости и удивления. Это визуальная оценка, а не психологический диагноз.'
  });
}

router.get('/status', (_req, res) => {
  res.json({
    googleVisionConfigured: Boolean(process.env.GOOGLE_VISION_API_KEY),
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    geminiModel: GEMINI_MODEL,
    mode: process.env.GOOGLE_VISION_API_KEY || process.env.GEMINI_API_KEY ? 'mixed' : 'demo'
  });
});

router.post('/emotions', requireAuth, imageUpload.single('image'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'Выберите фотографию для анализа' });

    if (!process.env.GOOGLE_VISION_API_KEY) {
      if (process.env.GEMINI_API_KEY) {
        const visual = await analyzeVisibleExpressionWithGemini(req.file);
        if (!visual.faceDetected) return res.json({ mode: 'gemini-vision', faceDetected: false, message: visual.explanation || 'Лицо не обнаружено.', emotions: null });
        const raw = visual.emotions || {};
        const emotions = Object.fromEntries(['joy', 'sorrow', 'anger', 'surprise'].map((key) => [key, Math.max(0, Math.min(1, Number(raw[key] || 0) / 100))]));
        return res.json({ mode: 'gemini-vision', faceDetected: true, emotions, dominantEmotion: visual.dominantEmotion || Object.entries(emotions).sort((a, b) => b[1] - a[1])[0][0], message: visual.explanation || 'Приблизительная оценка видимого выражения лица.' });
      }
      return res.json({
        mode: 'demo',
        message: 'Демонстрационный результат. Для реального анализа настройте GEMINI_API_KEY и/или GOOGLE_VISION_API_KEY.',
        faceDetected: true,
        emotions: { joy: 0.8, sorrow: 0.1, anger: 0.05, surprise: 0.35 },
        dominantEmotion: 'joy'
      });
    }

    const googleResponse = await fetch(
      `https://vision.googleapis.com/v1/images:annotate?key=${encodeURIComponent(process.env.GOOGLE_VISION_API_KEY)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requests: [{ image: { content: req.file.buffer.toString('base64') }, features: [{ type: 'FACE_DETECTION', maxResults: 5 }] }] })
      }
    );
    const payload = await googleResponse.json();
    if (!googleResponse.ok || payload.error) return res.status(502).json({ message: payload.error?.message || 'Google Vision AI не смог обработать изображение' });

    const faces = payload.responses?.[0]?.faceAnnotations || [];
    if (!faces.length) return res.json({ mode: 'google-vision', faceDetected: false, message: 'Лицо на фотографии не обнаружено', emotions: null });

    const face = faces[0];
    const rawLikelihoods = { joy: face.joyLikelihood, sorrow: face.sorrowLikelihood, anger: face.angerLikelihood, surprise: face.surpriseLikelihood };
    const emotionFieldsAvailable = Object.values(rawLikelihoods).some((value) => value && value !== 'UNKNOWN');
    if (!emotionFieldsAvailable) {
      if (process.env.GEMINI_API_KEY) {
        const visual = await analyzeVisibleExpressionWithGemini(req.file);
        if (!visual.faceDetected) return res.json({ mode: 'google-vision + gemini-vision', faceDetected: true, emotionScoresAvailable: false, message: 'Google Vision обнаружил лицо; Gemini не смог подтвердить лицо на изображении.', emotions: null, faceCount: faces.length });
        const raw = visual.emotions || {};
        const emotions = Object.fromEntries(['joy', 'sorrow', 'anger', 'surprise'].map((key) => [key, Math.max(0, Math.min(1, Number(raw[key] || 0) / 100))]));
        return res.json({ mode: 'google-vision + gemini-vision', faceDetected: true, emotionScoresAvailable: true, emotions, dominantEmotion: visual.dominantEmotion || Object.entries(emotions).sort((a, b) => b[1] - a[1])[0][0], message: `Google Vision обнаружил ${faces.length} лицо(лиц). Приблизительная оценка видимого выражения выполнена Gemini. ${visual.explanation || ''}` });
      }
      return res.json({ mode: 'google-vision', faceDetected: true, emotionScoresAvailable: false, emotions: null, faceCount: faces.length, message: 'Google Vision обнаружил лицо, но поля эмоций вернули UNKNOWN. Добавьте GEMINI_API_KEY для резервной визуальной оценки выражения.' });
    }

    const emotions = Object.fromEntries(Object.entries(rawLikelihoods).map(([key, value]) => [key, likelihoodScore[value] ?? null]));
    const knownEmotions = Object.entries(emotions).filter(([, value]) => value !== null);
    const dominantEmotion = knownEmotions.sort((a, b) => b[1] - a[1])[0]?.[0] || null;
    res.json({ mode: 'google-vision', faceDetected: true, emotionScoresAvailable: true, emotions, dominantEmotion, faceCount: faces.length });
  } catch (error) {
    next(error);
  }
});

router.post('/recommend', requireAuth, async (req, res, next) => {
  try {
    const preferences = String(req.body.preferences || '').trim().slice(0, 500);
    const movies = await Movie.find({ isActive: true }).select('title description genre year rating duration posterUrl').limit(100);
    if (!movies.length) return res.json({ mode: 'demo', recommendations: [], explanation: 'Каталог пока пуст.' });

    if (process.env.GEMINI_API_KEY) {
      const compactCatalog = movies.map((movie) => ({
        id: movie._id.toString(), title: movie.title, genres: movie.genre,
        year: movie.year, rating: movie.rating, description: movie.description.slice(0, 250)
      }));
      const result = await callGemini({
        systemInstruction: 'Ты киноконсультант. Выбирай только фильмы из переданного каталога. Верни строго JSON: {"ids":["id1","id2","id3"],"explanation":"краткое объяснение на русском"}. Не придумывай названия и id. Выбирай до трёх фильмов.',
        prompt: `Предпочтения зрителя: ${preferences || 'Подбери три разных хороших фильма'}. Каталог фильмов: ${JSON.stringify(compactCatalog)}`
      });
      const allowedIds = new Set(movies.map((movie) => movie._id.toString()));
      const ids = Array.isArray(result.ids) ? [...new Set(result.ids.filter((id) => allowedIds.has(id)))].slice(0, 3) : [];
      const byId = new Map(movies.map((movie) => [movie._id.toString(), movie]));
      return res.json({ mode: 'gemini', explanation: result.explanation || 'Подборка Gemini по вашим предпочтениям.', recommendations: ids.map((id) => byId.get(id)).filter(Boolean) });
    }

    const terms = preferences.toLowerCase().split(/[\s,.;!?]+/).filter((term) => term.length > 2);
    const ranked = movies.map((movie) => {
      const haystack = `${movie.title} ${movie.description} ${movie.genre.join(' ')}`.toLowerCase();
      const score = terms.reduce((sum, term) => sum + (haystack.includes(term) ? 3 : 0), 0) + movie.rating / 10;
      return { movie, score };
    }).sort((a, b) => b.score - a.score).slice(0, 3).map((item) => item.movie);

    res.json({ mode: 'demo', explanation: 'Демонстрационный подбор по жанрам, описанию и рейтингу. Для генеративных рекомендаций добавьте GEMINI_API_KEY в server/.env.', recommendations: ranked });
  } catch (error) {
    next(error);
  }
});

export default router;

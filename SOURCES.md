# Источники и ссылки к лабораторной

Все гиперссылки PDF были извлечены и проверены на доступность. В таблице индивидуальных вариантов большая часть AI-ссылок относится к другим вариантам; для варианта 12 выбраны Google Vision и OpenAI.

## Основные материалы, использованные при реализации

- React: https://react.dev/ — современная документация React. Старый адрес `ru.reactjs.org` из PDF ведёт на архивную документацию.
- React API reference: https://react.dev/reference/react
- React руководство Metanit: https://metanit.com/web/react/
- React события: https://metanit.com/web/react/2.5.php
- React состояние классов: https://metanit.com/web/react/2.4.php
- React формы: https://metanit.com/web/react/3.3.php
- MDN, React: https://developer.mozilla.org/en-US/docs/Learn/Tools_and_testing/Client-side_JavaScript_frameworks/React_getting_started
- Node.js: https://nodejs.org/learn
- Metanit, Node.js: https://metanit.com/web/nodejs/1.1.php
- Metanit, Express: https://metanit.com/web/nodejs/4.1.php
- Metanit, MongoDB/Mongoose: https://metanit.com/web/nodejs/6.1.php
- MDN, Express + Mongoose: https://developer.mozilla.org/en-US/docs/Learn/Server-side/Express_Nodejs/mongoose
- Node.js authentication guide: https://nodejsdev.ru/guides/webdraftt/authentication/
- MERN example from the assignment: https://www.bezkoder.com/react-node-express-mongodb-mern-stack/
- OpenAI API reference: https://platform.openai.com/docs/api-reference
- OpenAI Chat Completions: https://platform.openai.com/docs/api-reference/chat
- Google Cloud Vision: https://cloud.google.com/vision/docs
- Google Vision face detection: https://docs.cloud.google.com/vision/docs/detecting-faces

## Важное уточнение по Google Vision

В PDF указана функция анализа эмоций зрителей. В актуальной документации Google Cloud Vision указано, что поля `joyLikelihood`, `sorrowLikelihood`, `angerLikelihood` и `surpriseLikelihood` устарели: с 15 октября 2026 года новые проекты и проекты без недавнего использования Face Detection получают `UNKNOWN`; с 14 января 2027 года `UNKNOWN` будет возвращаться для всех проектов. Поэтому код не трактует `UNKNOWN` как нулевую эмоцию: он показывает ограничение Google Vision и, при наличии OpenAI API key, использует отдельную резервную оценку только видимого выражения лица.

## Остальные ссылки из PDF

В PDF также перечислены общие материалы React/Node.js/Express и AI-сервисы Dialogflow, IBM Watson, Azure Custom Vision, Hugging Face, OpenAI Images, Google Places, Video Intelligence, AWS Rekognition, Google Routes, Healthcare API, Clarifai и AutoML. Они проверялись как ссылки из задания, но большинство относятся к другим строкам таблицы вариантов и в вариант 12 не включались. Часть старых/перенаправленных адресов не открывается в текущем просмотрщике; где это было нужно, использованы действующие официальные страницы-замены.


## Дополнительные ссылки для Gemini-интеграции

- Google AI Studio API keys: https://aistudio.google.com/apikey
- Gemini API generateContent: https://ai.google.dev/api/generate-content
- Gemini API models: https://ai.google.dev/gemini-api/docs/models
- Gemini API rate limits: https://ai.google.dev/gemini-api/docs/rate-limits
- Gemini API pricing: https://ai.google.dev/gemini-api/docs/pricing
- Google Cloud Vision Face Detection: https://cloud.google.com/vision/docs/detecting-faces

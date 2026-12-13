# SignBridge

SignBridge is a full-stack React and MySQL Indian Sign Language learning and translation platform.

## Architecture

```text
React / Vite Frontend -> Express REST API -> MySQL
```

Frontend: React 18, Vite, Tailwind CSS, Zustand, Framer Motion, MediaPipe Hands, Recharts, Web Speech API.

Backend: Node.js, Express, mysql2, bcryptjs, JSON Web Tokens, secure HTTP-only cookies, Zod validation.

## Installation

Requirements:

- Node.js 18 or newer
- npm
- MySQL 8 or compatible MariaDB

Install frontend and backend dependencies:

```powershell
npm install
npm run backend:install
```

Copy [.env.example](./.env.example) to `.env` and set real local values:

```dotenv
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
JWT_SECRET=replace-with-a-long-random-secret
JWT_EXPIRES_IN=7d
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your-mysql-password
DB_NAME=signbridge_app_db
DB_ALLOW_PUBLIC_KEY_RETRIEVAL=true
```

Do not commit `.env`.

## Database Setup

Create and migrate the database:

```powershell
npm run backend:migrate
npm run backend:seed
```

For an existing database, apply only the additive vocabulary migration and
conflict-checking vocabulary seed:

```powershell
npm run backend:migrate-vocabulary
npm run backend:seed-vocabulary
```

Migration `006_gesture_vocabulary.sql` adds independent validation status,
stable gesture codes, and emoji metadata. The safe vocabulary seed restores
the missing original Hang Loose row (ID 37) and inserts the new pending
candidates without rewriting existing gesture rows.

The migration creates `signbridge_app_db` and these tables:

| Table | Purpose |
|---|---|
| users | Account credentials and status |
| user_profiles | Profile image, biography and language |
| gesture_categories | Gesture category definitions |
| gestures | Library and recognition metadata |
| translation_sessions | Sign/text/voice session records |
| translation_history | User translation records |
| saved_phrases | Personal reusable phrases |
| conversations | Private conversation containers |
| conversation_messages | User conversation messages |
| user_settings | Personal preferences |
| user_gesture_progress | Practice and mastery records |
| password_reset_tokens | Hashed, expiring, single-use reset tokens |

Migration `005_gesture_visual_assets.sql` adds optional `visual_asset_url`,
`visual_asset_type` (`image`, `gif`, or `video`), and `visual_asset_status`
fields for possible future use. Text to Sign and Voice to Sign use the existing
Gesture Library emoji mappings and do not require these fields or external
visual files.

`DB_ALLOW_PUBLIC_KEY_RETRIEVAL=true` is required for local MySQL 8 accounts
that use `caching_sha2_password`. For a production MySQL deployment, prefer a
trusted TLS connection and disable public-key retrieval if the server supports
TLS certificate verification.

Foreign keys isolate private rows through `ON DELETE CASCADE` or `ON DELETE SET NULL`. Private queries always use `req.user.id` from the authenticated cookie.

Password reset tokens are stored as SHA-256 hashes with a 30-minute expiry and
single-use enforcement. SMTP credentials are required to send reset links;
when SMTP is not configured, the request endpoint returns a safe `503` response
instead of claiming that an email was sent.

## ER Diagram

```mermaid
erDiagram
  users ||--|| user_profiles : has
  users ||--|| user_settings : has
  users ||--o{ translation_sessions : starts
  users ||--o{ translation_history : creates
  users ||--o{ saved_phrases : saves
  users ||--o{ conversations : owns
  users ||--o{ user_gesture_progress : practices
  gesture_categories ||--o{ gestures : categorizes
  gestures ||--o{ translation_history : identifies
  gestures ||--o{ user_gesture_progress : tracks
  translation_sessions o|--o{ translation_history : includes
  conversations ||--o{ conversation_messages : contains
```

## Running the Application

Start the backend and frontend in separate terminals:

```powershell
npm run backend:dev
npm run dev
```

Open the Vite URL, normally `http://localhost:5173`.

Health check:

```text
GET http://localhost:5000/api/health
```

## Translator Manual Test

1. Open `http://localhost:5173`.
2. Sign in or sign up, then open the Live Translator.
3. Confirm the browser uses `localhost` or HTTPS, then click **Start Camera**.
4. Allow camera permission when prompted.
5. Hold one hand clearly in frame and verify that MediaPipe shows one hand and 21 landmark skeleton points.
6. Use the static practice patterns for a clearly held gesture, then add recognized words to the sentence.
7. Test remove, clear, copy, speak and save actions.
8. Open Conversation Mode and start the camera there; only static recognized signs should be added to the chat.
9. End the session or leave the translator and verify the camera stops.

### Text to Sign and Voice to Sign

Both modes use the same word/phrase matcher and merge database details with the
existing Gesture Library by gesture ID. The Library, Text to Sign, and Voice to
Sign consume this shared database-backed catalog. New candidate emojis are
word placeholders only; they do not represent verified ISL signs. Pending and
disabled entries remain visible as reference previews and cannot be emitted by
live webcam recognition. Unmatched words display “No verified gesture
available.” Word-by-word previews are not a grammatical ISL sentence
translation. Use the sequence controls to move between signs, play the
sequence, replay it, and adjust playback speed.

The gesture catalog endpoint filters to `validation_status = 'active'` by
default. The Library and translator previews request
`GET /api/gestures?includeInactive=true` to show all catalog statuses.

Dynamic gestures are intentionally not emitted until a verified ISL reference and
temporal implementation exist. The current static recognizer supports 10
synthetic static patterns; it does not support 30+ authentic ISL gestures.

## Authentication

- Signup hashes passwords with bcrypt and creates profile/settings rows.
- Login accepts email or phone and creates a JWT stored only in an HTTP-only cookie.
- `/api/auth/me` restores a refresh-persistent authenticated session.
- Logout clears the HTTP-only cookie.
- Private routes require authentication middleware.
- Password hashes and JWTs are never returned or persisted in LocalStorage.

## REST API

Authentication:

```text
POST /api/auth/signup
POST /api/auth/login
POST /api/auth/logout
GET  /api/auth/me
PUT  /api/auth/profile
PUT  /api/auth/password
POST /api/auth/forgot-password
POST /api/auth/reset-password
```

Gestures:

```text
GET  /api/gestures
GET  /api/gestures?includeInactive=true
GET  /api/gestures/categories
GET  /api/gestures/:id
POST /api/gestures/:id/progress
```

History and sessions:

```text
POST   /api/history/sessions
PUT    /api/history/sessions/:id/end
POST   /api/history
GET    /api/history
DELETE /api/history/:id
```

Phrases:

```text
POST   /api/phrases
GET    /api/phrases
PUT    /api/phrases/:id
DELETE /api/phrases/:id
```

Conversations:

```text
POST   /api/conversations
GET    /api/conversations
GET    /api/conversations/:id/messages
POST   /api/conversations/:id/messages
DELETE /api/conversations/:id
```

Dashboard and settings:

```text
GET /api/dashboard/stats
GET /api/settings
PUT /api/settings
```

## Gesture Recognition Notes

The library contains 36 entries across greetings, affirmations, numbers, common words, questions, family, emotions and daily communication.

The MediaPipe recognizer supports only clearly distinguishable static five-finger patterns. Movement, orientation, facial-expression and trained-model signs are marked with their recognition limitation instead of receiving false high-confidence recognition.

The ISL reference dictionary can be found at:

https://www.islrtc.nic.in/isl-dictionary

## Static Gesture Recognition Stage

The static recogniser uses normalized 21-landmark coordinates, joint angles,
finger extension/folding, thumb position and palm orientation. Recognition
requires consecutive stable frames, a confidence threshold and a cooldown
before history or speech repeats.

The developer calibration mode is available at:

```text
http://localhost:5173/?developer=1
```

Open the Translator and choose **Gesture Calibration**. The view shows the
21 live landmark coordinates, finger states, orientation, target gesture,
confidence availability and recognition history. Its dynamic sequence panel
shows the rolling buffer and movement metrics, records local reference and
test clips, and compares them with Dynamic Time Warping (DTW). Samples remain
in memory and are not uploaded unless you explicitly click **Export landmark
JSON**. That export contains landmark coordinates and relative timing only;
raw webcam video is never recorded or exported.

## Dynamic Recognition Stage

The dynamic pipeline buffers up to 75 smoothed single-hand landmark frames,
extracts hand-scale-normalized displacement, direction, speed, trajectory,
orientation change and finger-joint angle change, and segments movement by
speed, duration and a short stationary tail. The developer panel can compare
captured sequences with DTW as a calibration aid. That comparison is not a
trained model, a calibrated confidence score, or proof that a gesture is
authentic ISL. The named dynamic candidates remain unverified and disabled for
production classification. For manual hardware checks, first confirm an active
camera track and visible landmarks, then record a reference sequence, record a
repeat attempt, and inspect its DTW match/rejection. Only follow an
independently verified ISL reference when recording a named sign; otherwise
test an unlabeled movement and do not treat the result as recognition accuracy.

No dynamic sign is enabled for production translation yet. The ISLRTC
dictionary landing page is at
https://islrtc.nic.in/isl-dictionary/. This pass did not confirm word-level
handshape entries for the new vocabulary candidates, so they remain pending
reference verification and have no recognition pattern. Do not treat a
user-recorded sample or an emoji placeholder as an official sign.

Synthetic rule tests:

```powershell
npm run test:gesture-static
```

Current vocabulary status:

- 15 restored baseline gestures remain active for the static recognizer.
- 17 new everyday words are pending ISL reference and webcam verification.
- 22 existing reference gestures remain disabled.
- The pending emoji placeholders are not sign illustrations or live outputs.
- No static gesture is reported as physically tested until real webcam testing passes

## Troubleshooting

- `Access denied for user`: verify `DB_USER` and `DB_PASSWORD` in `.env`.
- `ECONNREFUSED`: start MySQL and verify `DB_HOST`/`DB_PORT`.
- `Unknown database`: run `npm run backend:migrate`.
- CORS error: set `FRONTEND_URL=http://localhost:5173`.
- JWT cookie not persisted: use the Vite proxy and same localhost origin.
- Camera unavailable: use localhost/HTTPS and allow browser camera permission.
- MySQL CLI unavailable: migration scripts use mysql2 and do not require the `mysql` command-line client.

## Verification Checklist

1. Start MySQL and confirm the database credentials.
2. Run migrations and seeds.
3. Start both backend and frontend.
4. Open `/api/health`.
5. Register two accounts and log out/in for each.
6. Add private history and phrases to both accounts.
7. Confirm User A cannot read or delete User B records.
8. Refresh the browser and confirm session recovery.
9. Confirm library displays at least 30 gestures.
10. Run `npm run build`.

# 🤟 SignBridge

### Communication Without Barriers.

**SignBridge** is a full-stack Indian Sign Language (ISL) learning and translation platform designed to make communication more accessible through technology.

The platform combines browser-based hand tracking, static gesture recognition, text-to-sign previews, voice interaction, a gesture library and personalized user dashboards.

Our goal is to provide an accessible digital environment where users can explore sign language, practice gestures and communicate through multiple interaction modes.

---

## ✨ Key Features

### 📷 1. Sign to Text

- Browser-based hand tracking using MediaPipe Hands.
- Real-time hand landmark visualization.
- Static gesture recognition.
- Confidence and recognition feedback.
- Text output for supported gestures.

### 💬 2. Text to Sign

- Enter words or phrases.
- View corresponding gesture library previews.
- Navigate between gesture sequences.
- Control sequence playback and speed.

### 🎙️ 3. Voice to Sign

- Speech input using the Web Speech API.
- Convert recognized speech into text.
- Display corresponding gesture previews.

### 🔊 4. Text and Speech Output

- Display recognized phrases.
- Read translations aloud.
- Support browser speech synthesis.

### 📚 5. Gesture Library

- Browse gesture vocabulary.
- Explore gesture categories.
- View active, pending and disabled reference entries.
- Practice available gesture references.

### 📊 6. Personal Dashboard

- Total translations.
- Session statistics.
- Average translations per session.
- Most-used gestures.
- Translation activity charts.
- Translation source analytics.

### 💾 7. Saved Phrases and History

- Save frequently used phrases.
- Access previous translations.
- Manage personal translation records.
- View conversation history.

### 🔐 8. Authentication

- User registration and login.
- Secure password hashing.
- HTTP-only authentication cookies.
- Protected user-specific data.
- Password reset functionality.

### 💬 9. Conversation Mode

- Two-way communication interface.
- Sign and text interaction.
- Speech-assisted communication.

### ⚙️ 10. Additional Features

- Responsive user interface.
- Light and dark themes.
- User preferences.
- Gesture calibration tools.
- Dynamic gesture sequence experimentation.

---

## 🛠️ Technology Stack

| Component        | Technologies        |
| ---------------- | ------------------- |
| Frontend         | React 18, Vite      |
| Styling          | Tailwind CSS        |
| State Management | Zustand             |
| Animations       | Framer Motion       |
| Backend          | Node.js, Express.js |
| Database         | MySQL               |
| Database Driver  | mysql2              |
| Hand Tracking    | MediaPipe Hands     |
| Charts           | Recharts            |
| Speech           | Web Speech API      |
| Authentication   | JWT, bcryptjs       |
| Validation       | Zod                 |

---

## 🏗️ System Architecture

The application follows a full-stack client-server architecture.

```text
             USER
               |
               v
        REACT FRONTEND
          (Vite)
               |
               v
        EXPRESS REST API
               |
       Authentication
       Middleware
               |
               v
          MYSQL DB
               |
               v
       USER-SPECIFIC DATA
```

### Project Architecture

- **Frontend:** Handles the user interface, gesture interaction, camera processing and speech features.
- **Backend:** Handles API requests, authentication, business logic and database operations.
- **Database:** Stores user accounts, gesture vocabulary, translation history, conversations and preferences.

---

## 📂 Project Structure

```text
signbridgeReact/
│
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── migrations/
│   ├── routes/
│   ├── seeds/
│   ├── utils/
│   ├── server.js
│   └── package.json
│
├── shared/
│
├── src/
│   ├── components/
│   │   ├── Auth/
│   │   ├── Conversation/
│   │   ├── Dashboard/
│   │   ├── Landing/
│   │   ├── Library/
│   │   ├── Settings/
│   │   └── Translator/
│   │
│   ├── lib/
│   ├── store/
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
│
├── test/
├── .env.example
├── .gitignore
├── index.html
├── package.json
├── tailwind.config.js
└── vite.config.js
```

---

## ⚙️ Installation and Setup

### Prerequisites

Install the following:

- Node.js 18 or newer
- npm
- MySQL 8 or compatible MariaDB

### Step 1: Clone the Repository

```bash
git clone https://github.com/lakshchhabra07-gif/SignBridge.git

cd SignBridge
```

### Step 2: Install Dependencies

```powershell
npm install
npm run backend:install
```

### Step 3: Configure Environment Variables

Copy `.env.example` to `.env` and configure your local database credentials.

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

**Important:** Never upload your actual `.env` file or database passwords to GitHub.

### Step 4: Database Setup

Run the database migrations and seed commands:

```powershell
npm run backend:migrate
npm run backend:seed
```

For an existing database, the additional vocabulary migration can be applied using:

```powershell
npm run backend:migrate-vocabulary
npm run backend:seed-vocabulary
```

### Step 5: Start the Application

Open two separate terminals.

**Terminal 1 — Backend**

```powershell
npm run backend:dev
```

**Terminal 2 — Frontend**

```powershell
npm run dev
```

Open the application:

http://localhost:5173

Backend health check:

http://localhost:5000/api/health

---

## 🗄️ Database Design

SignBridge uses MySQL to store user information, gesture vocabulary, translation records and application data.

### Main Database Tables

| Table                 | Purpose                                  |
| --------------------- | ---------------------------------------- |
| users                 | Account credentials and status           |
| user_profiles         | Profile image, biography and language    |
| gesture_categories    | Gesture category definitions             |
| gestures              | Gesture library and recognition metadata |
| translation_sessions  | Sign, text and voice session records     |
| translation_history   | Individual translation records           |
| saved_phrases         | Personal reusable phrases                |
| conversations         | Private conversation containers          |
| conversation_messages | Conversation messages                    |
| user_settings         | Personal preferences                     |
| user_gesture_progress | Practice and mastery records             |
| password_reset_tokens | Secure password reset tokens             |

### Entity Relationship Diagram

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

### Database Security

- Passwords are hashed using bcrypt.
- Authentication uses JWT stored in HTTP-only cookies.
- Private database queries use the authenticated user ID.
- Password reset tokens are stored as SHA-256 hashes.
- Password reset tokens have a 30-minute expiry and single-use enforcement.
- Foreign keys maintain relationships between database records.

---

## 🔌 REST API Endpoints

### Authentication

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

### Gesture Management

```text
GET  /api/gestures
GET  /api/gestures?includeInactive=true
GET  /api/gestures/categories
GET  /api/gestures/:id
POST /api/gestures/:id/progress
```

### Translation History

```text
POST   /api/history/sessions
PUT    /api/history/sessions/:id/end
POST   /api/history
GET    /api/history
DELETE /api/history/:id
```

### Saved Phrases

```text
POST   /api/phrases
GET    /api/phrases
PUT    /api/phrases/:id
DELETE /api/phrases/:id
```

### Conversations

```text
POST   /api/conversations
GET    /api/conversations
GET    /api/conversations/:id/messages
POST   /api/conversations/:id/messages
DELETE /api/conversations/:id
```

### Dashboard and Settings

```text
GET /api/dashboard/stats
GET /api/settings
PUT /api/settings
```

---

## 🧠 Gesture Recognition System

SignBridge uses MediaPipe Hands for browser-based hand tracking.

MediaPipe provides 21 hand landmark points that help describe hand position, finger movement and hand orientation.

### Static Gesture Recognition

The static recognizer uses:

- Normalized hand landmark coordinates.
- Finger extension and folding.
- Joint angles.
- Thumb position.
- Palm orientation.
- Consecutive stable frames.
- Confidence thresholds.
- Recognition cooldown.

The system identifies supported static patterns and converts recognized outputs into text.

### Current Recognition Limitations

The current implementation has a limited set of supported static recognition patterns.

Not every entry in the Gesture Library is a working webcam-recognizable sign.

Pending and disabled entries are maintained as reference vocabulary and are not emitted by live webcam recognition.

Dynamic gestures are not enabled for production translation.

The platform does not claim complete ISL sentence recognition or a fully trained sign language recognition model.

### ISL Reference

Indian Sign Language reference dictionary:

https://www.islrtc.nic.in/isl-dictionary

---

## 🔬 Dynamic Gesture Development

SignBridge also contains an experimental dynamic gesture analysis pipeline.

It includes:

- Landmark sequence buffering.
- Up to 75 smoothed single-hand landmark frames.
- Hand-scale-normalized displacement.
- Direction and speed extraction.
- Trajectory analysis.
- Orientation change.
- Finger-joint angle change.
- Dynamic Time Warping (DTW) comparison.

The developer calibration panel can capture and compare landmark sequences.

These experimental comparisons are not a trained recognition model or proof of authentic ISL recognition accuracy.

### Developer Calibration Mode

Open:

```text
http://localhost:5173/?developer=1
```

Navigate to the Translator and select **Gesture Calibration**.

The panel provides landmark visualization, finger states, orientation information, sequence buffering and experimental matching.

Landmark samples remain in memory unless explicitly exported.

Raw webcam video is not recorded or exported by the landmark JSON export feature.

---

## 🧪 Testing and Verification

SignBridge includes automated tests for important application components.

### Available Test Areas

- Authentication validation.
- Dashboard statistics.
- Dynamic gesture recognition.
- Gesture API.
- Gesture translation.
- Gesture vocabulary consistency.
- Vocabulary matching.
- Speech playback.
- Static recognition.

### Run Tests

```powershell
npm run test:gesture-static
```

### Build Verification

```powershell
npm run build
```

### Manual Testing Checklist

1. Start MySQL.
2. Run database migrations and seeds.
3. Start the backend and frontend.
4. Check the backend health endpoint.
5. Register a new account.
6. Log in and verify session persistence.
7. Open the Translator.
8. Allow camera permissions.
9. Verify hand landmarks.
10. Test supported static gestures.
11. Test Text to Sign.
12. Test Voice to Sign.
13. Test speech output.
14. Save phrases and check history.
15. Check dashboard statistics.
16. Verify user-specific data isolation.
17. Test logout and login again.

Camera, microphone and audible playback must also be checked manually in the browser.

---

## 🛠️ Troubleshooting

| Problem                     | Possible Solution                                             |
| --------------------------- | ------------------------------------------------------------- |
| Database access denied      | Verify MySQL username and password                            |
| ECONNREFUSED                | Start MySQL and check DB_HOST and DB_PORT                     |
| Unknown database            | Run database migrations                                       |
| CORS error                  | Verify FRONTEND_URL                                           |
| Authentication cookie issue | Use the Vite proxy and same localhost origin                  |
| Camera unavailable          | Use localhost or HTTPS and allow camera permission            |
| Microphone unavailable      | Allow browser microphone permission                           |
| MySQL CLI unavailable       | Migration scripts use mysql2 and do not require the MySQL CLI |

---

## 🔒 Privacy and Security

- Camera processing runs in the browser.
- Raw webcam video is not uploaded by the landmark JSON export feature.
- Passwords are hashed before database storage.
- Authentication cookies are HTTP-only.
- User-specific records are scoped to the authenticated account.
- Environment secrets are excluded from version control.

---

## 🚀 Future Scope

Potential future improvements include:

- Expanded verified ISL gesture vocabulary.
- Trained dynamic gesture recognition.
- Improved sentence-level ISL translation.
- More gesture practice exercises.
- Enhanced accessibility features.
- Additional language support.
- Improved learning analytics.
- More comprehensive mobile optimization.

---

## 👨‍💻 Project Information

**Project Name:** SignBridge

**Project Type:** Full-Stack Web Application

**Domain:** Artificial Intelligence, Accessibility and Web Development

**Frontend:** React.js

**Backend:** Node.js and Express.js

**Database:** MySQL

**Repository:** https://github.com/lakshchhabra07-gif/SignBridge

---

### Our Vision

**Communication should never be a barrier.**

SignBridge aims to make sign language learning and communication more accessible by bringing technology, inclusivity and innovation together.

_Built with ❤️ for a more inclusive world._

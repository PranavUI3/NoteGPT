# 📚 NoteGPT — Turn YouTube Videos into Study Notes

**Stop watching the same lecture again and again just to find one important topic. Let NoteGPT turn your YouTube lectures into structured, readable PDF study notes.**

NoteGPT is an AI-powered study assistant that converts individual YouTube videos into well-organized study notes and downloadable PDFs. Simply paste a YouTube URL, let NoteGPT extract the available transcript, and generate notes with the help of AI.

Whether you're a student preparing for exams, a developer learning a new technology, or someone taking an online course, NoteGPT helps you spend less time making notes and more time learning.

> 🎯 **The goal:** Make learning from YouTube easier by transforming video lectures into organized study material that you can read, revise, save, and share.

---

## 📌 Table of Contents

- [Why NoteGPT?](#-why-notegpt)
- [Who Can Use NoteGPT?](#-who-can-use-notegpt)
- [How It Works](#-how-it-works)
- [Features](#-features)
- [Example Use Cases](#-example-use-cases)
- [Technology Stack](#-technology-stack)
- [Getting Started](#-getting-started)
- [Environment Configuration](#-environment-configuration)
- [How to Use](#-how-to-use)
- [Generated Study Notes](#-generated-study-notes)
- [API Documentation](#-api-documentation)
- [Project Structure](#-project-structure)
- [Troubleshooting](#-troubleshooting)
- [Limitations](#-limitations)
- [Future Improvements](#-future-improvements)
- [Contributing](#-contributing)
- [License](#-license)

---

## 🤔 Why NoteGPT?

YouTube has become one of the biggest platforms for learning. Students and developers use it to learn programming, mathematics, data science, artificial intelligence, and many other subjects.

However, learning through long videos comes with a few problems:

- **Time-consuming revision:** You need to search through an entire video to find a particular concept.
- **Manual note-taking:** Writing notes while watching lectures can interrupt your learning.
- **Unorganized information:** Important concepts, examples, and explanations can get lost in long videos.
- **Difficult revision:** Going through multiple hours of lectures before an examination is not always practical.

### The solution: NoteGPT

NoteGPT automates the note-making process.

1. Paste a YouTube video URL.
2. NoteGPT retrieves the video information.
3. It extracts the available captions or transcript.
4. Groq-powered AI processes the transcript.
5. Structured study notes are generated.
6. Download your notes as a formatted PDF.

Instead of manually writing everything, you get a document that you can use for learning and revision.

---

## 👥 Who Can Use NoteGPT?

NoteGPT is designed for anyone who learns through YouTube.

| User | How NoteGPT helps |
|---|---|
| 🎓 Students | Convert university lectures into revision notes. |
| 💻 Developers | Create notes from programming and technical tutorials. |
| 🤖 AI/ML Learners | Organize information from AI, ML, and data science lectures. |
| 📖 Self-learners | Keep structured notes from online learning resources. |
| 👨‍🏫 Teachers | Prepare supplementary study material from lectures. |
| 🔬 Researchers | Organize educational video content for later reference. |

**You don't need to be a developer to use NoteGPT once it is running.** The web interface is designed around a simple workflow: paste a link, generate notes, and download the PDF.

---

## ⚙️ How It Works

NoteGPT uses a simple AI-powered processing pipeline.

```mermaid
flowchart TD
    A["YouTube Video URL"] --> B["Video Metadata Extraction"]
    B --> C["Transcript Extraction"]
    C --> D["Transcript Cleaning"]
    D --> E["Text Chunking"]
    E --> F["Groq LLM Processing"]
    F --> G["Structured Markdown Notes"]
    G --> H["ReportLab PDF Generation"]
    H --> I["Read or Download PDF"]
```

### Processing explained

**1. Video Metadata Extraction**

NoteGPT retrieves basic video information using the YouTube Data API v3. If the API key is unavailable or quota is exceeded, it uses YouTube oEmbed as a fallback for supported metadata.

**2. Transcript Extraction**

The application uses `youtube-transcript-api` to retrieve available captions or transcripts.

**3. Transcript Cleaning and Chunking**

Unnecessary transcript noise is cleaned. Long transcripts are divided into overlapping chunks to make processing easier and preserve context between sections.

**4. AI Note Generation**

Groq LLM processes the transcript and generates structured Markdown study notes.

**5. PDF Generation**

ReportLab converts the generated notes into a formatted PDF document.

**6. Reading and Downloading**

The generated PDF can be viewed directly in the browser, opened separately, or downloaded for offline revision.

---

## ✨ Features

### 🎥 1. YouTube Video Support

Paste a YouTube URL in different formats:

- `youtube.com/watch?v=VIDEO_ID`
- `youtu.be/VIDEO_ID`
- `youtube.com/shorts/VIDEO_ID`
- `youtube.com/live/VIDEO_ID`
- `youtube.com/embed/VIDEO_ID`
- Raw 11-character YouTube video ID.

### 🔍 2. Automatic Video Preview

- Retrieves video metadata using YouTube Data API v3.
- Uses oEmbed as a fallback.
- Displays a preview before processing.

### 📝 3. Automatic Transcript Extraction

- Extracts available YouTube captions.
- Cleans transcript noise.
- Supports long transcripts through overlapping chunking.

### 🧠 4. AI-Powered Study Notes

- Uses Groq LLM for note generation.
- Supports separate models for notes and summaries.
- Includes fallback models for rate-limit situations.
- Converts transcripts into structured Markdown content.

### 📄 5. Professional PDF Generation

Generated PDFs support:

- Structured headings and subheadings.
- Bold and italic formatting.
- Tables.
- Highlighted callout boxes.
- Dark-themed code blocks.
- Clickable hyperlinks.
- Page numbers and footers.

### 👀 6. Built-in PDF Viewer

- Read generated notes without leaving the application.
- Open PDF separately.
- Download PDF.
- Regenerate notes.
- Expand or collapse the original transcript.

### 💾 7. Database Support

- MySQL support through `DATABASE_URL`.
- Automatic local SQLite fallback.
- Saves video entries and generated notes.
- Maintains a list of previously processed videos.

---

## 💡 Example Use Cases

Here are some ways you can use NoteGPT in your daily learning routine.

**Example 1: Learning Data Structures and Algorithms**

You find a two-hour DSA lecture on YouTube.

Instead of manually writing every explanation, paste the video URL into NoteGPT and generate structured notes for revision.

**Example 2: Learning Artificial Intelligence**

You are following a playlist about AI Engineering.

Process individual lectures and maintain separate PDF notes for topics such as:

- LLMs and Prompt Engineering
- AI Agents
- RAG
- Vector Databases
- Tool Calling

**Example 3: University Examination Preparation**

Your professor uploads a lecture about Software Engineering.

Generate study notes from the video and use them as supplementary revision material.

*Note: The first version processes individual videos, not entire playlists automatically.*

---

## 🛠️ Technology Stack

NoteGPT combines modern frontend development, backend APIs, AI models, and document generation.

| Technology | Purpose |
|---|---|
| React | Frontend user interface |
| TypeScript | Frontend type safety |
| Vite | Frontend development server |
| FastAPI | Backend REST API |
| Python | Backend processing |
| Groq API | AI-powered notes and summaries |
| GPT-OSS 20B | Primary notes generation model |
| GPT-OSS 120B | Primary summary generation model |
| YouTube Data API v3 | Video metadata |
| YouTube oEmbed | Metadata fallback |
| youtube-transcript-api | Transcript extraction |
| ReportLab | PDF generation |
| MySQL | Persistent database option |
| SQLite | Automatic local database fallback |

---

# 🚀 Getting Started

Want to run NoteGPT on your own computer?

Follow these steps to download, configure, and run the project locally.

## 1. Prerequisites

Make sure you have installed:

- Python (a version compatible with the backend dependencies).
- Node.js and npm.
- Git.
- A Groq API key.
- A YouTube Data API v3 key (optional).

You can install the required tools from their official websites:

- [Download Python](https://www.python.org/downloads/)
- [Download Node.js](https://nodejs.org/)
- [Download Git](https://git-scm.com/)
- [Get a Groq API Key](https://console.groq.com/keys)
- [Google Cloud Console — YouTube Data API](https://console.cloud.google.com/)

**Important:** YouTube API access is optional. NoteGPT has an oEmbed fallback for metadata retrieval.

## 2. Download the Project

Open your terminal and clone the repository:

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

Navigate into the project directory:

```bash
cd NoteGPT
```

Replace `YOUR_GITHUB_REPOSITORY_URL` with the actual repository URL.

## 3. Set Up the Backend

Navigate to the backend directory:

```bash
cd backend
```

Create a Python virtual environment:

```bash
python -m venv venv
```

Activate the virtual environment.

**Windows:**

```bash
venv\Scripts\activate
```

**Linux / macOS:**

```bash
source venv/bin/activate
```

Install the backend dependencies:

```bash
pip install -r requirements.txt
```

Create a `.env` file in the backend directory and configure your environment variables as explained below.

Start the FastAPI server:

```bash
uvicorn app.main:app --reload
```

Your backend should now be running at:

`http://127.0.0.1:8000`

To explore the API documentation, visit:

`http://127.0.0.1:8000/docs`

## 4. Set Up the Frontend

Open a second terminal.

Navigate to the frontend directory:

```bash
cd frontend
```

Install the dependencies:

```bash
npm install
```

Start the React development server:

```bash
npm run dev
```

Your frontend should now be available at:

`http://localhost:5173`

## 5. Start Using NoteGPT

Once both servers are running:

1. Open `http://localhost:5173` in your browser.
2. Paste a public YouTube video URL.
3. Preview the video information.
4. Start generating study notes.
5. Wait for the AI processing to finish.
6. Read the generated PDF.
7. Download your notes for offline use.

Congratulations! NoteGPT is now running locally on your computer.

---

# 🔐 Environment Configuration

NoteGPT uses environment variables to manage API keys, model selection, and database configuration.

Create a `.env` file inside the backend directory.

Add the following configuration:

```env
# YouTube Data API
YOUTUBE_API_KEY=your_youtube_data_api_v3_key

# Groq API
GROQ_API_KEY=your_groq_api_key

# AI Models
GROQ_NOTES_MODEL=openai/gpt-oss-20b
GROQ_SUMMARY_MODEL=openai/gpt-oss-120b

# Database Configuration
DATABASE_URL=mysql+pymysql://root:password@localhost:3306/playlist_notegpt
```

### Environment Variables Explained

| Variable | Description |
|---|---|
| `YOUTUBE_API_KEY` | Optional YouTube Data API key. |
| `GROQ_API_KEY` | Required API key for Groq. |
| `GROQ_NOTES_MODEL` | Model used for generating study notes. |
| `GROQ_SUMMARY_MODEL` | Model used for generating summaries. |
| `DATABASE_URL` | Optional MySQL database connection string. |

### Database Configuration

NoteGPT supports two database options:

**Option 1: MySQL**

Configure `DATABASE_URL` with your MySQL credentials and database name.

```env
DATABASE_URL=mysql+pymysql://root:password@localhost:3306/playlist_notegpt
```

Make sure MySQL is running and the database exists.

**Option 2: SQLite**

If MySQL is not configured, NoteGPT automatically falls back to a local SQLite database:

```text
playlist_notegpt.db
```

This makes it easier to run the project without setting up a separate database server.

### 🔒 Security Reminder

- Never upload your `.env` file to GitHub.
- Never expose your Groq API key in frontend code.
- Add `.env` and other sensitive configuration files to `.gitignore`.
- Use your own API keys when running your own instance.

---

## 📖 How to Use NoteGPT

### Step 1 — Enter a YouTube URL

Copy the URL of a public YouTube video and paste it into the application.

### Step 2 — Preview the Video

NoteGPT retrieves the available video metadata and displays a preview.

### Step 3 — Generate Notes

Start processing the video. NoteGPT extracts the available transcript and sends it through the AI note-generation pipeline.

### Step 4 — Read Your Notes

Once generation is complete, the application displays the generated PDF inside the browser.

### Step 5 — Download Your PDF

Use the download option to save your study notes locally.

### Step 6 — Regenerate When Needed

If you want a fresh version of the notes, use the regenerate option.

---

## 📄 Generated Study Notes

NoteGPT generates formatted PDF documents instead of providing only plain text.

The PDF renderer supports different content elements to make technical and educational notes easier to read.

| PDF Element | Purpose |
|---|---|
| Headings | Separate topics and sections |
| Bold text | Highlight important concepts |
| Italic text | Emphasize explanations |
| Tables | Organize comparisons and information |
| Callout boxes | Highlight important points |
| Code blocks | Display programming examples |
| Hyperlinks | Provide clickable references |
| Page footers | Improve document navigation |

**Screenshots and Demo**

Add your application screenshots here:

```text
docs/
├── home-page.png
├── video-preview.png
├── processing-screen.png
└── generated-pdf.png
```

Once you add the screenshots, display them using:

```markdown
![NoteGPT Home Page](docs/home-page.png)

![Generated Study Notes](docs/generated-pdf.png)
```

---

## 🔌 API Documentation

NoteGPT uses FastAPI to expose REST API endpoints.

You can explore and test these endpoints through the built-in Swagger UI.

**Swagger URL:**

`http://127.0.0.1:8000/docs`

### Available API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | Health check and active database backend |
| POST | `/video/preview` | Preview individual YouTube video metadata |
| POST | `/courses` | Save a YouTube video entry |
| GET | `/courses` | List saved video notes |
| GET | `/courses/{id}` | Retrieve video note details |
| DELETE | `/courses/{id}` | Delete saved video notes |
| POST | `/courses/{id}/process` | Extract transcript and generate Markdown notes in background |
| GET | `/courses/{id}/progress` | Check live generation progress |
| GET | `/courses/{id}/videos/{video_id}/notes` | Retrieve transcript and Markdown notes |
| POST | `/courses/{id}/videos/{video_id}/process` | Regenerate notes |
| GET | `/courses/{id}/pdf` | Stream formatted PDF (`?download=true` to download) |
| GET | `/courses/{id}/notes/download` | Download raw Markdown notes |

---

## 📁 Project Structure

The following is a suggested overview of the repository organization. Adjust it to match the actual source tree.

```text
NoteGPT/
│
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── routes/
│   │   ├── services/
│   │   ├── models/
│   │   └── ...
│   │
│   ├── requirements.txt
│   └── .env
│
├── frontend/
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── ...
│
├── docs/
│   └── screenshots/
│
├── .gitignore
└── README.md
```

---

## 🧰 Troubleshooting

Here are some common problems you may encounter while running NoteGPT.

### 1. Groq API Error

**Problem:** Notes are not generating or the API returns an error.

**Possible solutions:**
- Check whether your `GROQ_API_KEY` is correct.
- Check your Groq API usage and rate limits.
- Verify that your selected model is available to your account.
- Check the backend terminal for error messages.

### 2. YouTube Transcript Not Available

**Problem:** NoteGPT cannot extract the transcript.

**Possible solutions:**
- Make sure captions are available for the video.
- Try another public YouTube video.
- Check whether the video restricts transcript access.

Not every YouTube video has accessible captions.

### 3. Frontend Cannot Connect to Backend

**Problem:** The application cannot communicate with FastAPI.

**Possible solutions:**
- Confirm that the backend server is running.
- Check that the API URL is configured correctly.
- Check the browser console and backend logs.
- Verify the application's CORS configuration.

### 4. MySQL Connection Error

**Problem:** The application cannot connect to MySQL.

**Possible solutions:**
- Check whether MySQL is running.
- Verify your username and password.
- Confirm that the database exists.
- Check the `DATABASE_URL` configuration.

You can also remove the MySQL configuration and use the automatic SQLite fallback.

### 5. PDF Is Not Generated

**Problem:** The application generates notes but cannot display or download the PDF.

**Possible solutions:**
- Check the backend logs.
- Verify ReportLab dependencies.
- Check whether Markdown-to-PDF rendering encounters unsupported content.
- Try generating the notes again.

---

## ⚠️ Limitations

NoteGPT is currently designed for individual video processing.

Some limitations to be aware of:

- Transcript extraction depends on captions being available and accessible.
- AI-generated notes may occasionally contain incomplete or incorrect information.
- Processing time depends on transcript length and API availability.
- Groq API usage is subject to the account's rate limits and model availability.
- YouTube metadata availability depends on the API or fallback response.
- This version does not automatically process an entire YouTube playlist.

Always cross-check important academic or technical information with the original learning material.

---

## 🔮 Future Improvements

NoteGPT is a project that can be expanded with additional learning features.

Potential improvements include:

- [ ] Complete YouTube playlist processing.
- [ ] Custom note-generation styles.
- [ ] Multiple languages for generated notes.
- [ ] AI-powered question and answer generation.
- [ ] Flashcards for revision.
- [ ] MCQ generation from video transcripts.
- [ ] Search inside generated notes.
- [ ] User authentication and personal libraries.
- [ ] Cloud PDF storage.
- [ ] AI chatbot for asking questions about generated notes.

These are planned ideas, not features currently included in v1.

---

## 🤝 Contributing

Contributions, suggestions, and bug reports are welcome!

If you want to improve NoteGPT, you can contribute by:

1. Forking the repository.
2. Creating a new feature branch.
3. Making your changes.
4. Testing your changes locally.
5. Submitting a Pull Request.

Example:

```bash
git checkout -b feature/new-feature

git add .

git commit -m "Add: new feature"

git push origin feature/new-feature
```

Then open a Pull Request on GitHub describing your changes.

You can also report bugs or suggest improvements through the repository's Issues section.

---

## 📜 License

This project is distributed under the license specified in the repository's `LICENSE` file.

If you intend to publish NoteGPT as an open-source project, add a suitable license file and mention its name here.

---

## ❤️ Acknowledgements

NoteGPT is built using open-source technologies and AI services.

Special thanks to the developers and communities behind:

- React and TypeScript
- FastAPI and Python
- Groq
- ReportLab
- YouTube Data API
- youtube-transcript-api
- MySQL and SQLite

---

## ⭐ Support the Project

If you find NoteGPT useful:

- Give the repository a ⭐ on GitHub.
- Share it with fellow students and developers.
- Report bugs and suggest new features.
- Contribute improvements to the project.

**Made for learners who want to spend less time making notes and more time understanding concepts.**

# NoteGPT — Learn More. Revise Better. 🚀

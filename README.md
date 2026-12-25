# 🎓 ScholarDesk – AI-Powered Academic Study Portal

\<p align="center">   \<strong>Your All-in-One Academic Companion – Learn Smarter with AI.\</strong> \</p>

\<p align="center">   \<a href="[https://academicstudyportal.ai.studio/](https://academicstudyportal.ai.studio/)">🌐 Live Demo\</a> \</p>

## 📖 About the Project

**ScholarDesk** is an AI-powered Academic Study Portal designed to simplify semester examination preparation for college students. It provides a centralized platform where students can easily access study materials, notes, previous-year question papers (PYQs), syllabus, and other essential academic resources.

Integrated with Google's Gemini API, the platform also provides intelligent academic assistance through its **Ask a Doubt** feature, helping students understand difficult concepts, generate summaries, and solve academic questions efficiently.

## ✨ Key Features

- **📚 Study Materials:** Access subject-wise notes, PDFs, and learning resources.
- **📝 Previous Year Papers:** Find and practice previous-year question papers.
- **📑 Syllabus:** Access semester-wise subjects and syllabus.
- **🤖 AI Ask a Doubt:** Get intelligent academic assistance powered by Google Gemini API.
- **📄 AI PDF Summarization:** Generate concise summaries of uploaded study materials.
- **💡 Smart Learning:** Get explanations of complex topics and step-by-step solutions.
- **🔐 Secure Authentication:** JWT-based authentication and protected user access.
- **📱 Responsive UI:** User-friendly interface across desktop, tablet, and mobile devices.

## 🛠️ Tech Stack

| Technology        | Purpose                       |
| ----------------- | ----------------------------- |
| HTML5             | Web structure                 |
| CSS3              | Styling and responsive design |
| JavaScript        | Application logic             |
| React.js          | Frontend components           |
| Next.js           | Frontend framework            |
| Node.js           | Backend runtime               |
| Express.js        | REST API development          |
| MongoDB           | Database                      |
| JWT               | Authentication                |
| Google Gemini API | AI-powered assistance         |

## 🤖 AI Integration – Google Gemini

The Ask a Doubt section uses the Google Gemini API to provide AI-powered academic support.

Key capabilities:

- Answer academic queries.
- Explain complex concepts in simple language.
- Summarize study materials.
- Assist with previous-year question solutions.
- Generate topic-wise explanations.

## 🏗️ Project Architecture

```text
ScholarDesk/
│
├── frontend/
│   ├── components/
│   ├── pages/
│   ├── public/
│   └── styles/
│
├── backend/
│   ├── controllers/
│   ├── models/
│   ├── routes/
│   ├── middleware/
│   ├── config/
│   └── server.js
│
├── README.md
└── .gitignore
```

*Note: This is a suggested architecture; adjust it to match your actual repository.*

## ⚙️ Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/YOUR_REPOSITORY.git
```

### 2. Navigate to the Project

```bash
cd YOUR_REPOSITORY
```

### 3. Install Dependencies

Install dependencies separately in your frontend and backend directories:

```bash
cd frontend
npm install

cd ../backend
npm install
```

### 4. Configure Environment Variables

Create a `.env` file in your backend directory:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
GEMINI_API_KEY=your_gemini_api_key
CLIENT_URL=http://localhost:3000
```

If required, configure the frontend API URL in its environment file:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```

**Important:** Never commit your `.env` file or expose API keys and database credentials publicly.

### 5. Run the Application

Start the backend:

```bash
cd backend
npm run dev
```

Start the frontend in another terminal:

```bash
cd frontend
npm run dev
```

Open your browser and visit:

```text
http://localhost:3000
```

*Use the development scripts configured in your respective package.json files.*

## 🔒 Security

- JWT-based authentication.
- Secure password hashing.
- Environment-based secret management.
- Protected API endpoints.
- Backend-side Gemini API integration.

## 🌐 Live Demo

**Explore ScholarDesk here:**

[https://academicstudyportal.ai.studio/](https://academicstudyportal.ai.studio/)

## 🎯 Project Objective

The main objective of ScholarDesk is to make academic resources easily accessible to college students while reducing manual study effort through AI-powered assistance.

It aims to create a smarter, more organized, and efficient learning experience by bringing essential study resources and intelligent academic support together on one platform.

## 👨‍💻 Author

**Sameer Sawan**

B.Tech – Computer Science and Engineering

Interested in Full-Stack Development, Data Structures & Algorithms, and AI-powered applications.

---

\<p align="center">
&#x20; ⭐ If you find this project useful, consider giving it a star!
\</p>

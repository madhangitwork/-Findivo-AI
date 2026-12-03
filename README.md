# Findivo AI 🛍️

### AI-Powered Product Discovery & Price Comparison Assistant

Findivo AI is an AI-powered shopping assistant that helps users discover products using images or text searches. It analyzes product details and helps users explore shopping options across online platforms.

## ✨ Features

- 🔐 User authentication with Clerk
- 🔎 Product search using text
- 📸 Product image upload and AI analysis
- 🤖 AI-powered product identification using Gemini
- 🛒 Shopping product discovery
- ❤️ Wishlist functionality
- 📱 Responsive user interface

## 🛠️ Tech Stack

### Frontend
- Next.js
- React
- TypeScript
- Tailwind CSS
- Clerk Authentication

### Backend
- Python
- FastAPI
- Gemini API

## 📁 Project Structure

```text
AI_Product_Analysis_Assistant/
│
├── backend/
│   ├── app.py
│   ├── database/
│   ├── routes/
│   ├── services/
│   └── requirements.txt
│
├── frontend/
│   ├── app/
│   ├── public/
│   ├── package.json
│   └── proxy.ts
│
└── .gitignore
```

## ⚙️ Installation

### 1. Clone the repository

```bash
git clone https://github.com/madhangitwork/-Findivo-AI.git
```

### 2. Backend Setup

```bash
cd -Findivo-AI/backend
python -m venv venv
```

Activate the virtual environment on Windows:

```powershell
.\venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Configure your backend environment variables in a `.env` file.

Start the backend:

```bash
uvicorn app:app --reload --port 8002
```

### 3. Frontend Setup

Open another terminal:

```bash
cd -Findivo-AI/frontend
npm install
```

Configure the required environment variables in `.env.local`.

Start the frontend:

```bash
npm run dev
```

Open:

http://localhost:3000

## 🔑 Environment Variables

Configure your own API credentials locally.

- Gemini API key
- Clerk publishable key
- Clerk secret key

Never upload API keys or secret credentials to GitHub.

## 🚀 Project Status

Currently under development.

## 👨‍💻 Developer

Developed as a personal full-stack AI project.

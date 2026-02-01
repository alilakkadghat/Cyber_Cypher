# Cyber Cypher - Payment Operations Agent

**Cyber Cypher** is an intelligent Payment Operations Agent designed to monitor, analyze, and optimize payment transactions in real-time. Powered by **Google's Gemini 2.0 Flash**, it autonomously detects anomalies, provides reasoning for payment failures, and visualizes network health through a futuristic, high-performance dashboard.

![Dashboard Preview](./frontend/public/dashboard-preview.png)
*(Note: Add a screenshot of the dashboard here if available)*

## 🚀 Features

-   **Real-Time Transaction Simulation**: Simulates a live stream of payments across multiple providers (Stripe, PayPal, Adyen).
-   **AI-Powered Reasoning**: Uses Gemini 2.0 Flash to analyze failed transactions and decide on actions (e.g., Retry, Alert Ops).
-   **Interactive 3D Visuals**: Integrates Spline 3D models for a premium, immersive user experience.
-   **Live Data Visualization**: Real-time charts and metrics using Recharts and Framer Motion.
-   **Modern Tech Stack**: Built with the latest web technologies for speed and scalability.

## 🛠️ Tech Stack

### Backend
-   **Framework**: FastAPI (Python)
-   **AI Model**: Google Gemini 2.0 Flash (`google-genai`)
-   **WebSockets**: Real-time data streaming to the frontend.
-   **State Management**: In-memory agent state with history tracking.

### Frontend
-   **Framework**: Next.js 15 (React 19)
-   **Styling**: TailwindCSS v4
-   **Animations**: Framer Motion
-   **3D Elements**: Spline (@splinetool/react-spline)
-   **Charts**: Recharts
-   **Icons**: Lucide React

## 📋 Prerequisites

Before running the project, ensure you have the following installed:
-   **Python 3.9+**
-   **Node.js 18+** (LTS recommended)
-   **Google Gemini API Key**: Get one from [Google AI Studio](https://aistudio.google.com/).

## ⚙️ Installation & Setup

### 1. Backend Setup

Navigate to the backend directory and set up the Python environment.

```bash
cd backend
python -m venv venv

# Windows
venv\Scripts\activate
# Mac/Linux
# source venv/bin/activate

pip install -r requirements.txt
```

Create a `.env` file in the `backend` directory and add your API key:

```env
GENAI_API_KEY=your_gemini_api_key_here
```

### 2. Frontend Setup

Navigate to the frontend directory and install dependencies.

```bash
cd frontend
npm install
```

## 🏃‍♂️ Running the Application

### Start the Backend
From the `backend` directory (with venv activated):

```bash
# Run with uvicorn (auto-reload enabled)
uvicorn main:app --reload --port 8000
```
The backend will start at `http://localhost:8000`.

### Start the Frontend
From the `frontend` directory:

```bash
npm run dev
```
The frontend will start at `http://localhost:3000`.

## 🔍 Usage

1.  Open the frontend in your browser.
2.  Watch as simulated transactions flow in.
3.  The **Payment Agent** will analyze failures (e.g., timeouts, insufficient funds) and display its reasoning in the "AI Decisions" panel.
4.  Real-time metrics for each provider (Success/Failure rates) will update automatically.

## 🤝 Contributing

Contributions are welcome! Please fork the repository and submit a pull request.

## 📄 License

This project is licensed under the MIT License.

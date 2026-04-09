# PredictGoal: AI-Powered Football Analysis Platform

PredictGoal is a sophisticated web application designed for football enthusiasts who want to leverage the power of data and artificial intelligence for match analysis and prediction. It offers a rich, interactive dashboard, real-time match tracking, and a transparent look into the performance of its AI prediction models.

## Key Features

- **Live Dashboard**: View upcoming, live, and finished matches from top football leagues across Europe. The dashboard features a clean, card-based layout with real-time score updates.
- **AI Match Analysis**: Dive deep into any match to get AI-generated insights. This includes:
  - **Outcome Probabilities**: A visual chart showing the predicted probabilities for a home win, draw, or away win.
  - **Detailed Insights**: A textual analysis of the key factors influencing the match.
  - **Confidence & Difficulty**: The AI's confidence level in its prediction and a score for how difficult the match is to predict.
- **User Predictions**: Engage with the matches by making your own outcome and score predictions. Track your accuracy over time on your personal profile page.
- **AI Performance Transparency**: A dedicated dashboard to monitor the AI's historical performance. It includes:
  - Overall accuracy metrics.
  - Performance breakdown by league and AI confidence level.
  - A complete, verifiable list of past predictions versus actual results.
- **Real-Time Event Timeline**: For live matches, click to open a modal displaying a chronological timeline of key events, including goals, cards, and substitutions.
- **Personalized Experience**:
  - **Authentication**: Secure user sign-up and login using email/password or Google.
  - **Profile Page**: View your prediction stats and recent history.
  - **Private Notes**: Add personal analysis notes to any match.
- **Hybrid Data Strategy**: The app intelligently fetches data from multiple sports APIs to ensure reliability and data richness. If one API is down, another acts as a fallback.

## Technology Stack

- **Framework**: [Next.js](https://nextjs.org/) (App Router)
- **Language**: [TypeScript](https://www.typescriptlang.org/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)
- **UI Components**: [ShadCN UI](https://ui.shadcn.com/)
- **Generative AI**: [Google Gemini](https://deepmind.google/technologies/gemini/) via [Genkit](https://firebase.google.com/docs/genkit)
- **Backend & Database**: [Firebase](https://firebase.google.com/)
  - **Firestore**: For caching AI insights, storing user predictions, and saving personal notes.
  - **Firebase Authentication**: For managing user accounts.
- **Data APIs**: A resilient, hybrid approach combining data from:
  - **TheSportsDB**: Primary source for live match events and team badges.
  - **football-data.org**: Primary source for fixture lists and historical data.
  - **API-Football & ESPN**: Used as fallback sources to ensure data availability.
- **State Management**: React Hooks & Context API
- **Charts & Visualizations**: [Recharts](https://recharts.org/)

## Project Structure

The codebase is organized into several key directories:

- `/src/app`: Contains all pages and layouts, following the Next.js App Router structure.
- `/src/components`: Reusable React components, organized by feature (e.g., `dashboard`, `live`, `predictions`).
- `/src/lib`: Core application logic, services, and utility functions.
  - `football-service.ts`: The central service for fetching and consolidating data from multiple sports APIs.
  - `firebase-actions.ts`: Functions for interacting with Firestore (reading/writing data).
  - `types.ts`: TypeScript type definitions for the main data models.
- `/src/ai`: All Genkit-related code for interacting with the Gemini model.
  - `/flows`: Defines the AI prompts and logic for generating match insights.
- `/src/hooks`: Custom React hooks for managing stateful logic, such as authentication and data fetching.
- `/src/firebase`: Configuration and provider setup for the Firebase SDK.

## How It Works

1.  **Data Aggregation**: The `football-service.ts` fetches match data from multiple APIs. It prioritizes sources based on the type of data needed (e.g., TheSportsDB for live scores, football-data.org for upcoming fixtures).
2.  **AI Insight Generation**: When a user requests analysis for a match, the app calls a serverless Genkit flow. This flow compiles match data into a prompt, which is sent to the Google Gemini model. The model returns a structured JSON object containing its analysis and predictions.
3.  **Caching**: To optimize performance and reduce API costs, generated AI insights and team badge URLs are cached in Firestore with a set TTL.
4.  **User Interaction**: Users can sign in, make predictions, and write notes. This data is stored securely in Firestore and linked to their user ID.
5.  **Validation**: The AI Performance dashboard fetches all cached insights and compares them against the final match results (fetched from the live APIs) to calculate and display real-time accuracy metrics.

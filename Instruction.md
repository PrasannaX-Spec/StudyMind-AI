Problem Statement
Students spend significant time manually converting PDFs, lecture slides, and textbook content into notes, flashcards, and quizzes, yet most existing tools only provide generic “text‑to‑questions” generation. These tools rarely adapt to individual strengths and weaknesses, do not understand concept relationships across chapters, and offer little support for long‑term retention or self‑reflection. As a result, students keep practicing in a one‑size‑fits‑all way, repeatedly make the same conceptual mistakes, and receive almost no guidance on how to adjust their study strategies over time. There is a need for an AI‑powered study system that not only auto‑generates summaries, flashcards, and quizzes from uploaded material, but also tracks concept‑level performance, personalizes difficulty and question style, identifies misconceptions, schedules spaced revision, and supports metacognitive skills through progress insights and reflection prompts. This project aims to build such an adaptive, MERN‑based AI study companion that goes beyond simple quiz generation to provide a truly personalized learning journey.

Real Problem
Students waste a lot of time manually creating notes, flashcards, and questions from PDFs and slides, and even then they don’t get personalized, adaptive practice.

Existing AI tools can generate questions, but they rarely adapt to a student’s weak areas, support true difficulty control, or explain why the student is struggling with specific concepts.

Core Idea
A web app that converts raw study material into smart, adaptive learning content and continuously focuses on each student’s weak topics.

User uploads:

PDF notes, lecture slides, or textbook image text

Or pastes custom text/notes

App generates:

Clean, bullet‑point summarized notes

Topic‑wise flashcards (Q&A style)

MCQs with correct answers and explanations

Adaptive follow‑up questions for weak areas

Concept‑level feedback explaining common confusions

Unique “New” Features (Beyond Normal Tools)
Adaptive Weak‑Area Booster
Tracks performance per concept (e.g., Trees, Normalization, OSI layers).

Automatically generates extra notes, flashcards, and quizzes focused on topics the student repeatedly gets wrong.

True Personalized Difficulty & Style
Student chooses level (beginner / intermediate / advanced) and preferred question style (definitions, numericals, scenario‑based).

AI adjusts question difficulty, depth of explanations, and type of questions based on these preferences.

Concept‑Level Understanding Diagnosis
After quizzes, the system uses AI to summarize learning gaps, for example:

“You confuse hashing vs encryption; revisit these differences.”

“You know definitions but struggle with application questions in DBMS.”

Provides short, targeted “fix your misconception” explanations using the original notes.

Smart Human‑in‑the‑Loop Control
Student can highlight parts of the PDF/text and ask:

“Generate flashcards only from this section”

“Create more formula‑focused questions from this page”

User can mark questions as “core” or “ignore”, guiding future generations and improving the next AI outputs.

Spaced‑Repetition Inspired Revision
Flashcards and quizzes for each concept are scheduled based on how often the student answers correctly.

Weak topics are shown more frequently; strong topics are spaced out to support long‑term retention.

MERN + AI Breakdown
React (Frontend)
Note viewer + editor for AI‑generated summaries.

Flashcard interface with flip animation and “easy/medium/hard” rating.

Quiz UI with MCQs, explanations, and result screen.

Progress dashboard showing:

Accuracy per topic

Difficulty over time

Upcoming revision schedule.

Node.js + Express (Backend)
File upload & text extraction endpoints (PDF + image OCR).

APIs to:

Create and manage subjects/chapters

Trigger AI summary, flashcard, and quiz generation

Log quiz attempts and flashcard ratings

Compute per‑concept performance and schedule next revision.

MongoDB (Database) – High‑Level Collections
users: profile, preferences, level, etc.

projects / subjects: one per subject/chapter.

notes: raw text + AI summaries per project.

flashcards: concept, question, answer, difficulty, lastReviewed, successRate.

quizzes: generated questions grouped by topic and difficulty.

quizAttempts: score, responses, concept‑wise stats and timestamps.

AI (LLM + Optional Vision/OCR)
Summarization:

LLM to convert raw extracted text into structured, bullet‑point notes.

Flashcard Generation:

LLM to produce concise Q&A pairs for each concept.

MCQ Generation:

LLM to create diverse MCQs with plausible distractors and explanations.

Adaptive & Diagnostic Logic:

LLM prompts that take past performance + concept tags to:

Generate targeted remedial notes/questions.

Produce natural‑language feedback on misconceptions and suggest what to review next.
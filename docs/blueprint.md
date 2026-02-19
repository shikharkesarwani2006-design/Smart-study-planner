# **App Name**: ExamSmart Planner

## Core Features:

- Login and Signup: Secure email and password authentication with Firebase. Redirects to dashboard upon successful login.
- Firestore Data Storage: Stores user data, subject details, progress, and statistics in Firestore. Follows a structured data model with collections and subcollections.
- Dashboard: Displays an overview of the user's exam preparation, including progress, streak, level, and key subject metrics.
- Add Subject: Allows users to add new subjects with details such as name, total topics, difficulty, and exam date.
- Progress Tracking: Tracks progress per subject using progress bars and color coding to indicate completion status. Displays days left for each exam.
- Daily Task Generator: Generates a daily study plan based on topic urgency, considering difficulty, remaining topics, and days left until the exam.
- Stress Meter: Calculates and displays the user's stress level based on subject difficulty, remaining topics, and days left, using a color-coded indicator.
- Weekly Reflection Tool: Summarizes overall progress, identifies the weakest and highest stress subjects, and the closest exam date. It suggests actions needed using reasoning and the users input about subjects, their weakness and days to take exam.

## Style Guidelines:

- Primary color: Deep sky blue (#3399FF) for focus and calmness.
- Background color: Light gray (#F0F0F0), providing a clean, distraction-free backdrop.
- Accent color: Teal (#008080) to highlight important elements.
- Body and headline font: 'Inter' for a modern, neutral, and readable design.
- Simple and consistent icons for easy navigation. The icon style should match the user interface.
- Responsive design for seamless use on all devices. Consistent spacing and alignment.
- Subtle animations for loading indicators and transitions.
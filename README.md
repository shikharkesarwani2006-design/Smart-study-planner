# 📚 Smart Exam Preparation Planner (ExamPlanner)

A productivity-focused web application designed to help students plan, track, and optimize their exam preparation efficiently.

---

## 🚀 Overview

Smart Exam Preparation Planner (ExamPlanner) is a full-stack application built using Firebase that helps students:

* Organize subjects and topics
* Generate daily study plans
* Track progress and performance
* Maintain consistency using streaks and analytics

This project is an extension of a desktop Tkinter-based app, now upgraded to a scalable web application using Firebase.

---

## ✨ Features

### 🔐 Authentication

* Secure login/signup using Firebase Authentication
* User-specific data storage

### 📘 Subject Management

* Add, edit, delete subjects
* Track preparation level per subject

### 📅 Daily Task Generator

* Automatically generates daily study tasks
* Smart distribution based on workload

### 📊 Dashboard & Analytics

* Visual progress tracking
* Study consistency insights

### 🔥 Streak & XP System

* Earn XP for completing tasks
* Maintain daily streaks

### 🧠 Stress Meter

* Monitor study stress levels
* Helps balance workload

### 🔄 Auto Rescheduling

* Incomplete tasks are rescheduled automatically

### 📝 Weekly Reflection

* Review weekly performance
* Improve future planning

---

## 🏗️ Tech Stack

### Frontend

* HTML, CSS, JavaScript

### Backend & Database

* Firebase Firestore (NoSQL Database)

### Authentication

* Firebase Authentication

### Hosting

* Firebase Hosting

---

## 📂 Project Structure

```
examplanner/
│── public/
│   ├── index.html
│   ├── styles/
│   ├── scripts/
│
│── firebase.json
│── .firebaserc
│── README.md
```

---

## ⚙️ Setup Instructions

### 1️⃣ Clone Repository

```
git clone https://github.com/your-username/examplanner.git
cd examplanner
```

### 2️⃣ Install Firebase CLI

```
npm install -g firebase-tools
```

### 3️⃣ Login to Firebase

```
firebase login
```

### 4️⃣ Initialize Firebase (if not already)

```
firebase init
```

### 5️⃣ Run Locally

```
firebase serve
```

### 6️⃣ Deploy

```
firebase deploy
```

---

## 🔥 Firebase Database Structure

```
users/{userId}/
│── subjects/
│── stats/
│── daily_tasks/
│── weekly_reflections/
```

---

## 📸 Screenshots

*Add screenshots of your app here*

---

## 💡 Future Improvements

* AI-based smart scheduling
* Mobile app version
* Notifications & reminders
* Integration with calendar apps

---

## 🤝 Contributing

Contributions are welcome!

1. Fork the repository
2. Create a new branch
3. Make your changes
4. Submit a pull request

---

## 📜 License

This project is open-source and available under the MIT License.

---

## 🙌 Acknowledgements

* Firebase for backend services
* Open-source community for inspiration

---

## 👨‍💻 Author

**Shikhar Kesarwani**

---

⭐ If you like this project, consider giving it a star on GitHub!

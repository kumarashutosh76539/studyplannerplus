

# 📚 AI Study Planner — Exam Prep Platform

## Overview
An AI-powered study platform for Indian competitive exams (JEE, NEET, UPSC, SSC, GATE, etc.) that generates personalized daily study plans, tracks progress, and quizzes students daily with MCQs — all with a colorful, motivational design.

---

## 🔐 1. User Authentication
- **Sign up / Login** with email & password
- User profile storing name and basic info
- Secure session management so students can track progress across devices

## 📝 2. Exam Setup Flow
- Student enters **exam name** (from a list of popular Indian competitive exams)
- Student enters **exam date**
- System calculates and displays **days remaining** with a countdown timer
- AI automatically loads the **full syllabus** for the selected exam (subjects, topics, subtopics)

## ⏰ 3. Study Availability Input
- Student inputs:
  - **Hours per day** available for study
  - **Days per week** available for study
- System uses this + days remaining + syllabus size to generate an optimized plan

## 📅 4. AI-Generated Study Plan
- AI creates a **day-by-day study schedule** covering the entire syllabus
- Each day shows specific topics to cover with time allocation
- Plan adapts to the student's available hours
- Visual calendar/timeline view with colorful progress indicators

## ✅ 5. Daily To-Do & Check-in System
- Daily to-do list generated from the study plan
- Student visits daily to **mark topics as completed or not**
- Visual streak tracker and motivational messages
- Progress bar showing overall syllabus completion

## 🧠 6. Daily Quiz (MCQ)
- When a student marks a topic as **completed ("Yes")**:
  - AI generates **10 MCQ questions** on that day's topic
  - Student answers all 10 questions
  - Shows **score as a percentage**
- **If score ≥ 50%**: Topic marked as ✅ completed with the percentage
- **If score < 50%**: 
  - ⚠️ Warning message to re-study the topic
  - Topic marked as **pending** and carried forward to the next day
  - Next day shows both: the pending topic + the originally scheduled topic

## 📊 7. Dashboard & Progress Tracking
- Overall progress percentage
- Daily streak counter with motivational badges
- Calendar heatmap showing study activity
- Subject-wise completion breakdown
- Performance trends from quiz scores

## 🎨 Design Style
- **Colorful & motivational** theme with bright gradients and progress animations
- Gamified elements: streaks, badges, progress rings
- Mobile-responsive design for studying on the go
- Encouraging messages and celebratory animations on milestones

## 🛠️ Technical Approach
- **Backend**: Lovable Cloud (Supabase) for database, auth, and edge functions
- **AI**: Lovable AI for syllabus generation, study plan creation, and MCQ generation
- **Database**: Tables for users, exams, study plans, daily tasks, quiz results, and progress tracking


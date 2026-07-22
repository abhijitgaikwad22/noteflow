# NoteFlow 📝

A modern, fast, and minimal note-taking application built with **React**, **TypeScript**, **Tailwind CSS**, and **Firebase**.

## ✨ Features

- 🚀 **Instant Guest Access**: Open NoteFlow and start capturing thoughts immediately—no login required upfront.
- 💾 **Local & Cloud Sync**: Guest notes are stored safely in `localStorage`. Log in anytime via Email or Google to automatically sync and back up notes to Firebase Firestore across all your devices.
- ⚠️ **Smart Exit Protection**: Warns guest users when closing or switching notes so they can save their work safely.
- ✍️ **Rich Text Editing**: Powered by TipTap editor supporting bold, italics, underline, bullet lists, code blocks, highlights, and links.
- 📁 **Folder Organization & Search**: Easily categorize notes into custom folders and perform fast real-time searches across titles and content.
- 📌 **Pin & Quick Actions**: Pin important notes to the top and delete notes easily with hover action popups.
- 🌙 **Modern Dark Aesthetics**: Smooth layout transitions built with Framer Motion and Lucide icons.

---

## 🛠️ Tech Stack

- **Frontend**: React 19, TypeScript, Vite
- **Styling & Animation**: Tailwind CSS, Framer Motion (`motion/react`), Lucide Icons
- **Rich Text Editor**: `@tiptap/react`
- **Backend & Database**: Firebase Auth, Cloud Firestore

---

## 🚀 Getting Started

### 1. Prerequisites
Ensure you have [Node.js](https://nodejs.org/) (v18+) installed.

### 2. Installation
```bash
npm install
```

### 3. Running Locally
Start the development server:
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 📄 License
This project is open-source and available under the [MIT License](LICENSE).

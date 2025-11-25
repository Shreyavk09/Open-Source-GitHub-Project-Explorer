# 💥 GIT_POP: GitHub Explorer: Pro Edition 🚀

> A full-stack, brutalist-styled web application for advanced GitHub repository discovery, persistent bookmarking, and real-time private note-taking, powered by **React** and **Firebase**.

---

## 💡 Project Overview

*GitHub Explorer: Pro Edition* (or **GIT\_POP**) provides an enhanced interface for searching, discovering, and analyzing GitHub repositories. It features a distinct **brutalist design** and uses a modern serverless backend architecture to offer persistent, user-specific data storage for bookmarks and notes.

### Key Technologies 🛠️

| Category | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend** | **React** (Hooks: `useReducer`, `useCallback`, `useEffect`) | Component-based UI and complex state management. |
| **Styling** | **Tailwind CSS** (Utility-First) | Fast, high-contrast, brutalist aesthetic. |
| **Backend/DB** | **Firebase Firestore** | Real-time persistence for bookmarks and notes. |
| **Auth** | **Firebase Authentication** | Anonymous or Custom Token sign-in for secure user segregation. |
| **API** | **GitHub Search API** | Core data source for repository discovery. |

---

## ✨ Core Features

* **GitHub Repository Search:** Powerful search functionality allowing filters by keywords and language, and sorting by metrics like **Stars**, **Forks**, or **Recent Updates**.
* **Persistent Bookmarks (Stash):** Save favorite repositories to a personal, real-time-synced **Stash** (Bookmarks) view using Firestore.
* **Personal Notes:** Attach private, editable notes to any bookmarked repository. Notes are synced in real-time, complete with a saving status indicator.
* **Repository Analytics Modal:** A detailed view displaying key metrics, license information, and the last update date for a selected repository.
* **Debounced Search:** Utilizes a **600ms debounce** on search input (`useRef` and `setTimeout`) to optimize API calls and prevent GitHub rate limiting.
* **Seamless Data Consistency:** Leverages Firebase's `onSnapshot` listeners to automatically refresh the UI when bookmarks or notes are modified, ensuring data integrity across sessions and devices. 

---

## 🛠 Setup and Configuration

This application requires a **Firebase Project** to run its backend features (authentication, bookmarks, and notes).

### 1. Prerequisites

1.  **Node.js** and **npm/yarn**.
2.  A **Firebase Project** with the following services enabled:
    * **Firestore Database** (configured).
    * **Authentication** (ensure **Anonymous Sign-in** is enabled).

### 2. Required Injected Variables

The application relies on these three variables, which **must be injected** into your build environment (e.g., via environment variables or a build script):

| Variable Name | Description | Data Type | Default Fallback (in code) |
| :--- | :--- | :--- | :--- |
| `__firebase_config` | The **JSON string** of your Firebase project configuration (API Key, Auth Domain, etc.). | `string` | N/A (must be provided) |
| `__app_id` | A **unique string** used as a namespace for this application's data within Firestore. | `string` | `'default-app-id'` |
| `__initial_auth_token` | *Optional.* A custom Firebase token for pre-authenticated access. If missing, the app defaults to **Anonymous Sign-In**. | `string` or `undefined` | `undefined` |

### 3. Firestore Data Structure

All user-specific data is stored under a secure, segmented path:

`artifacts / {__app_id} / users / {userId}`

| Collection | Document ID | Purpose | Data Example |
| :--- | :--- | :--- | :--- |
| **`/bookmarks`** | `{repoId}` (GitHub ID) | Stores the **full repository object** returned by the GitHub API. | `{ id: 12345, name: "repo-name", ... }` |
| **`/notes`** | `{repoId}` (GitHub ID) | Stores the user's private notes for the repository. | `{ content: string, updatedAt: string }` |

---

## 📂 Architecture Highlights

### State Flow: The Power of `useReducer`

The core state logic is managed by a single **React `useReducer`** hook, centralizing updates and ensuring predictable state transitions.

1.  **Actions:** All UI interactions (search input, bookmark click, modal open) dispatch descriptive actions (e.g., `UPDATE_FILTERS`, `OPEN_MODAL`).
2.  **Reducer:** The `appReducer` function processes the action type and payload, returning the **new state object**.
3.  **UI:** React re-renders components based on the updated state. 

### Data Synchronization Strategy

The application strictly follows a **"Read from Firebase, Write to Firebase"** pattern for maximum data integrity:

* **Reads (Real-time):** The main component uses two `useEffect` hooks with **`onSnapshot` listeners** to establish continuous, real-time connections to the `/bookmarks` and `/notes` collections.
* **Writes (Actions):** Handlers (`handleBookmarkToggle`, `handleNoteSave`) **directly call Firebase SDK functions** (`setDoc`, `deleteDoc`). They **do not** update the local state manually. The change in the database automatically triggers the `onSnapshot` listeners, which then dispatch a `SET_BOOKMARKS` or `SET_NOTES` action, completing the sync cycle.
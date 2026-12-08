# VibeGuard

**AI-Assisted Security Scanner and Remediation Platform for Vibe-Coded Applications**

VibeGuard is a full-stack application security (AppSec) analysis tool designed to detect, explain, and remediate common vulnerabilities introduced in rapidly prototyped or AI-generated ("vibe-coded") web applications.

---

## Screenshots

![Screenshot 1](1.png)
![Screenshot 2](2.png)
![Screenshot 3](3.png)
![Screenshot 4](4.png)
![Screenshot 5](5.png)
![Screenshot 6](6.png)
![Screenshot 7](7.png)
---

## Key Features

- **Multi-Vector Vulnerability Scanning:** Automatically scans source code for high-impact security flaws, including:
  - **SQL Injection (SQLi)** via unsanitized database queries
  - **Cross-Site Scripting (XSS)** in client-side rendering and DOM manipulation
  - **Prompt Injection** vulnerabilities in LLM-integrated workflows
- **AI-Assisted Remediation:** Generates context-aware, actionable code fixes alongside clear security explanations so developers understand *why* a pattern is vulnerable.
- **Approval Gateway & Diff Preview:** Lets developers review before/after code diffs before applying fixes.
- **Full-Stack Architecture:** Clean separation between the interactive web dashboard (`client/`) and the scanning and remediation engine (`server/`).

---

## Project Structure

```text
VibeGuard/
├── client/                 # Frontend web interface for code submission & scan results
├── server/                 # Backend scanning API, vulnerability rules & AI remediation logic
├── package.json            # Root dependencies and scripts
└── README.md               # Project documentation
```

---

## Tech Stack

- **Frontend:** JavaScript / React (`client/`)
- **Backend:** Node.js / Express (`server/`)
- **Security Analysis:** Static pattern matching + LLM-assisted vulnerability triage & remediation

---

## Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (v18 or higher recommended)
- `npm`

### Installation & Local Setup

1. **Clone the repository:**
   
```bash
   git clone [https://github.com/pandya-dhwanit/VibeGuard.git](https://github.com/pandya-dhwanit/VibeGuard.git)
   cd VibeGuard
   
```

2. **Install dependencies:**
   
```bash
   npm install
   cd client && npm install
   cd ../server && npm install
   
```

3. **Configure environment variables:**
   Create a `.env` file inside `server/` and add your API keys and port configuration:
   
```env
   PORT=5000
   API_KEY=your_llm_api_key_here
   
```

4. **Run the application:**
   Start the backend server and frontend client in separate terminals:
   
```bash
   # Terminal 1 - Backend
   cd server
   npm start

   # Terminal 2 - Frontend
   cd client
   npm start
   
```

---

## Author

**Dhwanit Pandya**  
GitHub: [@pandya-dhwanit](https://github.com/pandya-dhwanit)

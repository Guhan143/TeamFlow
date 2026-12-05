# TeamFlow – Team & Project Management System

**TeamFlow** is a full-stack team and project management application designed to simplify team collaboration, project tracking, task assignments, and workflow management.

It provides a centralized workspace where administrators, team managers, team leaders, and team members can collaborate effectively through role-based access control.

## Features

- **Authentication & Authorization** – Secure authentication and role-based access control.
- **User Management** – Create, manage, and organize users.
- **Team Management** – Create teams, assign managers and team leaders, and manage team members.
- **Project Management** – Create projects, assign teams, set priorities, and monitor progress.
- **Task Management** – Create tasks, assign members, track progress, and review submissions.
- **Resource Allocation** – Manage project resource requirements and team allocations.
- **Comments & Activity** – Support collaboration and track important activities.
- **Notifications** – Receive updates about assignments, submissions, and project activities.
- **Dashboard** – View important project and task information.
- **Analytics & Reports** – Monitor performance, workload, project progress, and task completion.
- **Light & Dark Themes** – Switch between themes with a persistent preference.

## User Roles

| Role | Responsibilities |
|---|---|
| Admin | Manage users, teams, projects, and overall system operations |
| Team Manager | Manage assigned projects and teams, allocate resources, and monitor progress |
| Team Leader | Create and assign team tasks, monitor progress, and review submissions |
| Member | Work on assigned tasks, update progress, collaborate, and submit completed work |

## Technology Stack

### Frontend
- React
- Vite
- Tailwind CSS
- JavaScript
- Recharts
- Lucide React
- Axios

### Backend
- Python
- FastAPI
- Pydantic
- PyMongo / MongoDB integration
- JWT Authentication

### Database
- MongoDB

## Project Structure

```text
TeamFlow/
├── Backend/
│   ├── app/
│   │   ├── api/
│   │   ├── core/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── services/
│   │   └── main.py
│   ├── tests/
│   └── requirements.txt
│
├── Frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── stores/
│   │   └── ...
│   ├── public/
│   └── package.json
│
└── README.md
```

*The structure above is illustrative; actual folders may vary as the project evolves.*

## Getting Started

### 1. Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd TeamFlow
```

### 2. Backend setup

```bash
cd Backend

python -m venv venv
```

Activate the virtual environment:

Windows:
```bash
venv\Scripts\activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Configure the required environment variables in your local `.env` file.

Start the backend:

```bash
uvicorn app.main:app --reload
```

Backend API:
`http://localhost:8000`

API documentation:
`http://localhost:8000/docs`

### 3. Frontend setup

Open another terminal:

```bash
cd Frontend
npm install
```

Configure the frontend environment variables, including the backend API URL.

Start the development server:

```bash
npm run dev
```

## Security

- Never commit `.env` files or production credentials.
- Keep JWT secrets and database credentials private.
- Configure production CORS with trusted frontend origins.
- Use environment variables for sensitive configuration.

## Project Goals

TeamFlow aims to improve team productivity, simplify project coordination, provide transparent task tracking, and make team performance easier to monitor.

## License

Choose and add an appropriate open-source license before distributing this project publicly.

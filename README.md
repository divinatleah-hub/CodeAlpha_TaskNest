
# TaskNest – Project Management System

TaskNest is a web-based project management application designed to help teams organize projects, manage tasks, collaborate with team members, and track project progress efficiently.

## 🚀 Features

### User Management
- User Registration and Login
- JWT-based Authentication
- User Profile Management

### Project Management
- Create New Projects
- View Project Details
- Update Projects
- Delete Projects
- Project Member Management

### Task Management
- Create, View, Update and Delete Tasks
- Assign Tasks to Team Members
- Set Task Priority
- Track Task Status
- Set Task Due Dates

### Collaboration
- Add and View Task Comments
- View Team Member Activities
- Task Assignment Notifications
- Comment Notifications

### Real-Time Communication
- Socket.IO Integration
- Real-Time Notifications
- Authenticated Socket Connections

## 🛠️ Technologies Used

### Frontend
- HTML5
- CSS3
- JavaScript

### Backend
- Node.js
- Express.js
- Socket.IO

### Database
- MySQL

### Authentication & Security
- JSON Web Token (JWT)
- bcryptjs
- CORS

### Development Tools
- Visual Studio Code
- MySQL Workbench
- Git
- GitHub

## 📁 Project Structure

```text
TaskNest/
│
├── config/
│   └── db.js
│
├── controllers/
│   ├── authController.js
│   ├── projectController.js
│   ├── taskController.js
│   ├── commentController.js
│   ├── notificationController.js
│   └── profileController.js
│
├── middleware/
│   └── authMiddleware.js
│
├── routes/
│   ├── authRoutes.js
│   ├── projectRoutes.js
│   ├── taskRoutes.js
│   ├── commentRoutes.js
│   ├── notificationRoutes.js
│   └── profileRoutes.js
│
├── public/
│   ├── index.html
│   ├── register.html
│   ├── dashboard.html
│   ├── profile.html
│   ├── style.css
│   ├── script.js
│   └── dashboard.js
│
├── uploads/
├── .env
├── .gitignore
├── package.json
├── package-lock.json
├── server.js
└── README.md
```

*Note: Folder structure-ai un actual project files-ku match aagura maadhiri verify pannu.*

## ⚙️ Installation and Setup

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

### 2. Navigate to Project Folder

```bash
cd TaskNest
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Create MySQL Database

Open MySQL Workbench and execute:

```sql
CREATE DATABASE tasknest_db;
```

Create the required tables using the project's database schema.

### 5. Configure Environment Variables

Create a `.env` file in the root directory.

```env
PORT=5000

DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=tasknest_db

JWT_SECRET=your_secret_key
```

Replace the placeholder values with your local configuration.

### 6. Start the Application

```bash
node server.js
```

### 7. Open in Browser

```text
http://localhost:5000
```

## 🔔 Real-Time Notifications

TaskNest uses Socket.IO to deliver real-time notifications when:
- A task is assigned to a team member.
- A project member adds a comment.

## 🔐 Security

- JWT-based authentication.
- Password hashing using bcryptjs.
- Protected API routes.
- Project membership verification.
- Authenticated Socket.IO connections.

## 🔮 Future Enhancements

- Forgot Password and Password Reset
- Email Notifications
- File Attachments
- Advanced Task Filtering
- Project Analytics and Reports

## 👩‍💻 Author

**Divina Trinity Leah RD**

Computer Science and Engineering Student

GitHub: [divinatleah-hub](https://github.com/divinatleah-hub)

---

⭐ If you find this project useful, consider giving it a star!

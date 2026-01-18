# 💼 Payroll Management System

A modern, enterprise-grade payroll management web application built with the MERN stack, featuring role-based dashboards, automated payroll processing, and a polished Bootstrap 5 UI with smooth animations.

![MERN Stack](https://img.shields.io/badge/Stack-MERN-green)
![Bootstrap](https://img.shields.io/badge/UI-Bootstrap%205-purple)
![License](https://img.shields.io/badge/License-MIT-blue)

## ✨ Features

### 🎯 Core Functionality
- **Role-Based Access Control**: Admin, HR, and Employee dashboards with specific permissions
- **Employee Management**: Complete CRUD operations with search, filter, and pagination
- **Salary Management**: Dynamic salary structure configuration with automatic tax calculation
- **Payroll Processing**: Automated monthly payroll generation with approval workflow
- **PDF Payslips**: Professional payslip generation and download
- **Audit Logging**: Complete tracking of all system actions for compliance

### 🎨 UI/UX Features
- **Modern Design**: Clean, corporate Bootstrap 5 interface
- **Smooth Animations**: Framer Motion animations and CSS transitions
- **Dark Mode**: Light/Dark theme toggle with localStorage persistence
- **Responsive Layout**: Mobile-friendly design using Bootstrap grid
- **Animated Sidebar**: Collapsible navigation with smooth transitions
- **Skeleton Loaders**: Loading states during API calls
- **Toast Notifications**: User-friendly success/error messages
- **Interactive Charts**: Chart.js visualizations for payroll analytics

### 🔐 Security
- **JWT Authentication**: Secure token-based authentication
- **Password Hashing**: bcrypt for secure password storage
- **Role Authorization**: Middleware-based access control
- **Input Validation**: express-validator for all routes
- **Audit Trail**: Complete action logging

## 🛠️ Technology Stack

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MongoDB** - NoSQL database
- **Mongoose** - ODM for MongoDB
- **JWT** - Authentication tokens
- **bcryptjs** - Password hashing
- **PDFKit** - PDF generation

### Frontend
- **React 18** - UI library
- **Vite** - Build tool
- **Bootstrap 5** - CSS framework
- **React Router** - Navigation
- **Axios** - HTTP client
- **Chart.js** - Data visualization
- **Framer Motion** - Animations
- **React Icons** - Icon library

## 📁 Project Structure

```
payroll-system/
├── backend/
│   ├── models/           # MongoDB schemas
│   ├── routes/           # API endpoints
│   ├── middleware/       # Auth, validation, error handling
│   ├── services/         # Business logic
│   ├── server.js         # Express server
│   ├── seed.js           # Database seeding
│   └── package.json
│
└── frontend/
    ├── src/
    │   ├── components/   # Reusable UI components
    │   ├── pages/        # Page components
    │   ├── context/      # React context (Auth, Theme)
    │   ├── utils/        # Helper functions
    │   ├── App.jsx       # Main app component
    │   └── main.jsx      # Entry point
    ├── index.html
    ├── vite.config.js
    └── package.json
```

## 🚀 Installation & Setup

### Prerequisites
- Node.js (v16 or higher)
- MongoDB (v5 or higher)
- npm or yarn

### Backend Setup

1. **Navigate to backend directory**
```bash
cd payroll-system/backend
```

2. **Install dependencies**
```bash
npm install
```

3. **Configure environment variables**

Create a `.env` file in the backend directory (already created):
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/payroll_db
JWT_SECRET=your_jwt_secret_key_change_in_production_2024
JWT_EXPIRE=7d
NODE_ENV=development
```

4. **Start MongoDB**

Make sure MongoDB is running on your system:
```bash
# Windows (if MongoDB is installed as a service)
net start MongoDB

# macOS/Linux
sudo systemctl start mongod
```

5. **Seed the database with dummy data**
```bash
npm run seed
```

6. **Start the backend server**
```bash
npm start
# or for development with auto-reload
npm run dev
```

Backend will run on `http://localhost:5000`

### Frontend Setup

1. **Navigate to frontend directory**
```bash
cd payroll-system/frontend
```

2. **Install dependencies**
```bash
npm install
```

3. **Start the development server**
```bash
npm run dev
```

Frontend will run on `http://localhost:5173`

## 👤 Default Login Credentials

After seeding the database, use these credentials to log in:

| Role     | Email                    | Password      |
|----------|--------------------------|---------------|
| Admin    | admin@payroll.com        | Admin@123     |
| HR       | hr@payroll.com           | HR@123        |
| Employee | john.doe@payroll.com     | Employee@123  |

## 📊 Database Schema

### User
- email, password (hashed), role (Admin/HR/Employee), isActive

### Employee
- employeeId, personal details, department, designation, bank details, user reference

### SalaryStructure
- employee reference, salary components (basic, HRA, allowances, bonus, deductions), effectiveFrom

### Payroll
- employee reference, month/year, salary snapshot, status (Pending/Approved/Locked), approval details

### AuditLog
- action, entity, performedBy, changes, timestamp

## 🎯 Key Features Explained

### Tax Calculation
The system uses configurable tax slabs:
- ₹0 - ₹2,50,000: 0%
- ₹2,50,001 - ₹5,00,000: 5%
- ₹5,00,001 - ₹10,00,000: 20%
- Above ₹10,00,000: 30%

### Payroll Workflow
1. HR/Admin generates monthly payroll
2. System calculates salary for all active employees
3. Payroll status: Pending → Approved → Locked
4. Employees can download PDF payslips once approved

### Role Permissions
- **Admin**: Full access to all features
- **HR**: Employee and payroll management
- **Employee**: View own salary and download payslips

## 🎨 UI Components

### Animated Components
- **StatCard**: Counter animation on mount
- **Sidebar**: Smooth collapse/expand transitions
- **Toast**: Slide-in notifications
- **Skeleton Loaders**: Shimmer effect during loading

### Charts
- **Line Chart**: Payroll trends over time
- **Doughnut Chart**: Department distribution and salary breakdown

## 📱 Responsive Design

The application is fully responsive and works seamlessly on:
- Desktop (1920px+)
- Laptop (1024px - 1920px)
- Tablet (768px - 1024px)
- Mobile (320px - 768px)

## 🔧 API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - Register new user (Admin only)
- `GET /api/auth/me` - Get current user
- `POST /api/auth/logout` - Logout

### Employees
- `GET /api/employees` - List employees (with pagination/search/filter)
- `GET /api/employees/:id` - Get employee details
- `POST /api/employees` - Create employee (HR/Admin)
- `PUT /api/employees/:id` - Update employee
- `DELETE /api/employees/:id` - Delete employee (Admin)

### Salary
- `GET /api/salary/:employeeId` - Get salary structure
- `POST /api/salary` - Create/update salary (HR/Admin)
- `GET /api/salary/:employeeId/history` - Salary revision history

### Payroll
- `POST /api/payroll/generate` - Generate payroll (HR/Admin)
- `GET /api/payroll` - List payroll records
- `GET /api/payroll/:id` - Get payroll details
- `PUT /api/payroll/:id/approve` - Approve payroll (HR/Admin)
- `PUT /api/payroll/:id/lock` - Lock payroll (Admin)
- `GET /api/payroll/:id/payslip` - Download PDF payslip

### Dashboard
- `GET /api/dashboard/admin` - Admin statistics
- `GET /api/dashboard/hr` - HR statistics
- `GET /api/dashboard/employee/:id` - Employee statistics

## 🧪 Testing

1. **Login with different roles** to test role-based access
2. **Create employees** via HR dashboard
3. **Configure salary structures** for employees
4. **Generate payroll** for the current month
5. **Approve and lock** payroll as Admin
6. **Download payslips** as Employee

## 🎓 Academic Project Notes

This project demonstrates:
- ✅ Full-stack MERN development
- ✅ RESTful API design
- ✅ JWT authentication and authorization
- ✅ Database modeling and relationships
- ✅ Modern UI/UX with animations
- ✅ Responsive design principles
- ✅ Code organization and best practices
- ✅ Error handling and validation
- ✅ PDF generation
- ✅ Real-world business logic

## 📝 Future Enhancements

- Leave management system
- Attendance tracking
- Email notifications
- Advanced reporting and analytics
- Export to Excel
- Multi-currency support
- Performance reviews
- Document management

## 🐛 Troubleshooting

### MongoDB Connection Error
- Ensure MongoDB is running
- Check MONGODB_URI in .env file
- Verify MongoDB is accessible on port 27017

### Port Already in Use
- Change PORT in backend .env file
- Change port in frontend vite.config.js

### CORS Issues
- Ensure backend CORS is configured correctly
- Check proxy settings in vite.config.js

## 📄 License

This project is created for educational purposes.

## 👨‍💻 Author

Created as a final-year academic project demonstrating modern web development practices.

---

**Note**: This is a demonstration project with dummy data. For production use, implement additional security measures, environment-specific configurations, and thorough testing.

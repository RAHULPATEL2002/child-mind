# Quick Start Guide - How to Run ChildMind

Follow these steps to get the project running on your local machine.

## Step 1: Prerequisites Check

Make sure you have installed:
- **Python 3.10+** - Check with: `python --version`
- **Node.js 18+** - Check with: `node --version`
- **MySQL 8.0+** - Check with: `mysql --version`
- **npm** (comes with Node.js) - Check with: `npm --version`

## Step 2: Set Up MySQL Database

1. Open MySQL command line or MySQL Workbench
2. Create the database:
```sql
CREATE DATABASE childmind CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```
3. Create a user (optional, or use root):
```sql
CREATE USER 'childmind_user'@'localhost' IDENTIFIED BY 'your_password';
GRANT ALL PRIVILEGES ON childmind.* TO 'childmind_user'@'localhost';
FLUSH PRIVILEGES;
```

## Step 3: Set Up Backend (Django)

1. **Open a terminal/command prompt** and navigate to the backend folder:
```bash
cd backend
```

2. **Create a virtual environment**:
```bash
# Windows
python -m venv venv

# macOS/Linux
python3 -m venv venv
```

3. **Activate the virtual environment**:
```bash
# Windows
venv\Scripts\activate

# macOS/Linux
source venv/bin/activate
```

4. **Install Python dependencies**:
```bash
pip install -r requirements.txt
```

5. **Create environment file**:
   - Create a file named `.env` in the `backend` folder
   - Copy this content and update with your database credentials:

```env
SECRET_KEY=django-insecure-change-this-to-a-random-string-in-production
DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1

DB_NAME=childmind
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_HOST=localhost
DB_PORT=3306

EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USE_TLS=True
EMAIL_HOST_USER=
EMAIL_HOST_PASSWORD=

CELERY_BROKER_URL=redis://localhost:6379/0
CELERY_RESULT_BACKEND=redis://localhost:6379/0

AI_ENGINE_ENABLED=True
AI_ANALYSIS_THRESHOLD=0.7
CHILD_DATA_RETENTION_DAYS=365
REQUIRE_PARENTAL_CONSENT=True
```

6. **Run database migrations**:
```bash
python manage.py migrate
```

7. **Create a superuser (admin account)**:
```bash
python manage.py createsuperuser
```
   - Enter email, first name, last name, and password when prompted

8. **Start the Django server**:
```bash
python manage.py runserver
```

✅ Backend is now running at: **http://localhost:8000**

## Step 4: Set Up Frontend (React)

1. **Open a NEW terminal/command prompt** (keep backend running)

2. **Navigate to the frontend folder**:
```bash
cd frontend
```

3. **Install Node.js dependencies**:
```bash
npm install
```

4. **Create environment file**:
   - Create a file named `.env` in the `frontend` folder
   - Add this content:

```env
REACT_APP_API_URL=http://localhost:8000
```

5. **Start the React development server**:
```bash
npm start
```

✅ Frontend is now running at: **http://localhost:3000**

## Step 5: Access the Application

1. **Open your web browser** and go to: `http://localhost:3000`

2. **Register a new account**:
   - Click "Sign up here" or go to `/register`
   - Choose your role (Parent, Child, Educator, or Professional)
   - Fill in the registration form

3. **Or login as admin**:
   - Go to `http://localhost:8000/admin`
   - Use the superuser credentials you created

## Common Issues & Solutions

### Issue: "Module not found" or import errors
**Solution**: Make sure you activated the virtual environment and installed requirements:
```bash
# Activate venv first
source venv/bin/activate  # or venv\Scripts\activate on Windows
pip install -r requirements.txt
```

### Issue: Database connection error
**Solution**: 
- Check MySQL is running
- Verify database credentials in `.env` file
- Make sure database `childmind` exists

### Issue: Port already in use
**Solution**: 
- Backend: Change port with `python manage.py runserver 8001`
- Frontend: React will ask to use a different port automatically

### Issue: CORS errors
**Solution**: Make sure backend is running and `CORS_ALLOWED_ORIGINS` in `settings.py` includes `http://localhost:3000`

### Issue: "mysqlclient" installation fails
**Solution** (Windows):
```bash
# Install MySQL client libraries first, then:
pip install mysqlclient
```

**Solution** (macOS):
```bash
brew install mysql
pip install mysqlclient
```

**Solution** (Linux):
```bash
sudo apt-get install default-libmysqlclient-dev
pip install mysqlclient
```

## Testing the Application

1. **Register as a Parent**:
   - Create account with role "Parent"
   - Login

2. **Create a Child Profile**:
   - Go to Dashboard
   - Create a child profile linked to your account

3. **Register as a Child** (separate account):
   - Create account with role "Child"
   - Login to see child-friendly interface

4. **Add Emotion Entries**:
   - Go to "How I Feel" or "Emotion Tracking"
   - Select emotion, time of day, intensity
   - Save entry

5. **View Dashboard**:
   - As parent, see analytics and insights
   - View alerts and recommendations

## Development Tips

- **Backend logs**: Check the terminal where Django is running
- **Frontend logs**: Check browser console (F12)
- **Database admin**: Access at `http://localhost:8000/admin`
- **API endpoints**: Available at `http://localhost:8000/api/`

## Next Steps

- Read `README.md` for feature overview
- Check `docs/API_DOCUMENTATION.md` for API details
- Review `docs/database_schema.md` for database structure

## Need Help?

- Check the main `README.md` file
- Review `SETUP.md` for detailed setup instructions
- Check error messages in terminal/console

---

**Happy Coding! 🚀**







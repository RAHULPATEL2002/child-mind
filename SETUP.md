# Setup Guide

## Prerequisites

- Python 3.10 or higher
- Node.js 18 or higher
- MySQL 8.0 or higher
- npm or yarn

## Backend Setup

1. Navigate to the backend directory:
```bash
cd backend
```

2. Create a virtual environment:
```bash
python -m venv venv
```

3. Activate the virtual environment:
- On Windows: `venv\Scripts\activate`
- On macOS/Linux: `source venv/bin/activate`

4. Install dependencies:
```bash
pip install -r requirements.txt
```

5. Create a `.env` file in the backend directory (copy from `.env.example`):
```bash
cp .env.example .env
```

6. Update the `.env` file with your database credentials and secret key.

7. Create the MySQL database:
```sql
CREATE DATABASE childmind CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

8. Run migrations:
```bash
python manage.py makemigrations core
python manage.py migrate
```

> Note: New models (GameSession, Reward, AIEmotionLog) were recently added. If you encounter migration issues, run `makemigrations` and then `migrate` as shown above.

9. Create a superuser:
```bash
python manage.py createsuperuser
```

10. Run the development server:
```bash
python manage.py runserver
```

The backend will be available at `http://localhost:8000`

## Frontend Setup

1. Navigate to the frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file (copy from `.env.example`):
```bash
cp .env.example .env
```

4. Update `.env` with your API URL (default: `http://localhost:8000`)

5. Start the development server:
```bash
npm start
```

The frontend will be available at `http://localhost:3000`

## Docker Setup (Alternative)

1. Navigate to the deployment directory:
```bash
cd deployment
```

2. Create a `.env` file with required environment variables:
```
SECRET_KEY=your-secret-key
DB_PASSWORD=your-db-password
DB_ROOT_PASSWORD=your-root-password
```

3. Start all services:
```bash
docker-compose up -d
```

## Initial Configuration

1. Access the Django admin at `http://localhost:8000/admin`
2. Log in with your superuser credentials
3. Create user accounts for different roles:
   - Parents
   - Children
   - Educators
   - Mental Health Professionals

4. For children accounts:
   - Create a child profile linked to a parent
   - Ensure parental consent is given

5. For professional accounts:
   - Create a professional profile
   - Verify the profile (admin action)

## Testing

### Backend Tests
```bash
cd backend
python manage.py test
```

### Frontend Tests
```bash
cd frontend
npm test
```

## Production Deployment

1. Set `DEBUG=False` in backend settings
2. Update `ALLOWED_HOSTS` with your domain
3. Configure proper database credentials
4. Set up SSL certificates
5. Configure static file serving
6. Set up proper backup procedures
7. Configure monitoring and logging

## Troubleshooting

### Database Connection Issues
- Verify MySQL is running
- Check database credentials in `.env`
- Ensure database exists and user has proper permissions

### Frontend API Connection Issues
- Verify backend is running
- Check `REACT_APP_API_URL` in frontend `.env`
- Check CORS settings in backend

### Migration Issues
- Run `python manage.py makemigrations` if models changed
- Run `python manage.py migrate` to apply migrations

## Support

For issues or questions, please refer to the main README.md or open an issue in the repository.







# 🚀 QUICK START - Run ChildMind Locally

## Prerequisites
- Python 3.8+
- Node.js 14+
- MySQL (or configured database)

---

## 🔧 Setup & Run

### Terminal 1: Backend (Port 8000)

```bash
cd backend
source venv/Scripts/activate    # Windows: venv\Scripts\activate
python manage.py migrate        # First time only
python manage.py runserver 8000
```

**Expected output:**
```
Starting development server at http://127.0.0.1:8000/
```

---

### Terminal 2: Frontend (Port 3000)

```bash
cd frontend
npm install                     # First time only
npm start
```

**Expected output:**
```
Compiled successfully!
On Your Network: http://localhost:3000
```

---

## ✅ Access Application

**Frontend:** http://localhost:3000
**Backend Admin:** http://localhost:8000/admin

---

## 📝 Test Login

### Option 1: Create New Account
1. Click "Sign Up"
2. Fill in email, password, name
3. Click "Register"

### Option 2: Use Existing Account
1. Email: `test@example.com`
2. Password: (check with team)

---

## 🔍 Check Network Communication

### In Browser Console (F12)
1. Open Network tab
2. Try login
3. Look for POST request to `/api/token/`
4. Should see:
   - Status: 200 ✓
   - Response: `{access, refresh}`

### Common Issues

**"Network Error"**
- [ ] Backend running? (port 8000)
- [ ] Frontend running? (port 3000)
- [ ] `.env` file exists in `frontend/`?
- [ ] Restart frontend after creating `.env`

**"Invalid Credentials"**
- Network works! ✓
- Try different email/password
- Or register new account

---

## 📚 Key URLs

| Service | URL | Purpose |
|---------|-----|---------|
| Frontend | http://localhost:3000 | React app |
| Backend | http://localhost:8000 | Django API |
| Admin | http://localhost:8000/admin | Django admin |
| API Docs | http://localhost:8000/api/ | REST endpoints |

---

## 🛑 Troubleshooting

### Backend won't start
```bash
python manage.py migrate       # Apply migrations
python manage.py runserver 8000
```

### Frontend won't start
```bash
rm -rf node_modules           # Windows: rmdir node_modules /s
npm install
npm start
```

### Port already in use
```bash
# Find process using port 3000
lsof -i :3000                 # macOS/Linux
netstat -ano | findstr :3000  # Windows

# Kill it
kill -9 <PID>                 # macOS/Linux
taskkill /PID <PID> /F        # Windows
```

---

## 📞 Support

Check `LOGIN_FIX_VERIFICATION.md` for detailed configuration info.

**Ready to go!** 🎉

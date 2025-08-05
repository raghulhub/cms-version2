# Healthcare Contract Management - Quick Commands

## 🚀 Start the Application (Choose One)

### Option 1: Using the script (Recommended)
```bash
./quick-restart.sh
```

### Option 2: Using npm
```bash
npm start
```

### Option 3: Using npm quick
```bash
npm run quick
```

### Option 4: Manual commands
```bash
# Kill existing servers
lsof -ti:3000 | xargs kill -9
lsof -ti:5173 | xargs kill -9

# Start development server
npm run dev
```

## 🌐 Application URLs

- **Home/Login**: http://localhost:3000
- **Login Page**: http://localhost:3000/login  
- **Dashboard**: http://localhost:3000/dashboard
- **Upload Page**: http://localhost:3000/upload
- **Insights**: http://localhost:3000/insights

## 🔧 Troubleshooting

### If localhost:3000 won't open:
1. Make sure no other apps are using port 3000
2. Run: `./quick-restart.sh`
3. Wait for "VITE ready" message
4. Open http://localhost:3000

### If you see errors:
1. Check terminal output for specific error messages
2. Try: `npm install` to reinstall dependencies
3. Try: `npm run build` to check for compile errors

### Common Issues:
- **Port already in use**: Run `lsof -ti:3000 | xargs kill -9`
- **Blank page**: Check browser console for JavaScript errors
- **404 errors**: Make sure you're using the development server, not production

## 📁 File Structure
- Frontend: `/CFsrc/frontend/`
- Backend: `/CFsrc/backend/` (Python FastAPI)
- Quick restart script: `/CFsrc/frontend/quick-restart.sh`

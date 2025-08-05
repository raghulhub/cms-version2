# Development Guide - Contract Management Solution

## Quick Start Instructions

### 🚀 **Fast Server Startup (Recommended)**

For the fastest startup and most reliable experience:

```bash
# Navigate to frontend directory
cd /Users/raghavendhargarlapati/Documents/cfdemo/CFsrc/frontend

# Build production version (one-time, unless code changes)
npm run build

# Serve on localhost:3000 with Python (FASTEST)
cd dist && python3 -m http.server 3000
```

**Access at: http://localhost:3000**

---

## Alternative Development Methods

### 🔧 **Development Server (Hot Reload)**

If you need hot reload for active development:

```bash
cd /Users/raghavendhargarlapati/Documents/cfdemo/CFsrc/frontend

# Start Vite dev server
npx vite --port 3000

# OR try with host flag if issues
npx vite --port 3000 --host
```

### 🏗️ **Production Preview**

To test production build with Vite:

```bash
cd /Users/raghavendhargarlapati/Documents/cfdemo/CFsrc/frontend

# Build first
npm run build

# Serve with Vite preview
npx vite preview --port 3000
```

---

## Common Issues & Solutions

### ❌ **Blank Page / 404 Error**
**Problem**: Server running but showing blank page or 404

**Solution**: 
1. Kill all Vite processes: `pkill -f vite`
2. Use Python HTTP server method (fastest solution)
3. Ensure you're in the correct directory

### ❌ **Port 3000 Already in Use**
**Problem**: Error about port being occupied

**Solution**:
```bash
# Check what's using port 3000
lsof -i :3000

# Kill process using port 3000
pkill -f ":3000"

# Or use a different port
npx vite --port 3001
```

### ❌ **TypeScript Compilation Errors**
**Problem**: JSX or TypeScript errors preventing compilation

**Solution**:
```bash
# Check for TypeScript errors
npx tsc --noEmit

# Check for React/JSX errors in UploadPage specifically
npx tsc --noEmit src/pages/UploadPage.tsx
```

---

## Project Structure Overview

```
CFsrc/frontend/
├── src/
│   ├── pages/
│   │   ├── UploadPage.tsx     # Main upload page with 5 sections
│   │   ├── LoginPage.tsx      # Entry point
│   │   ├── DashboardPage.tsx  # Dashboard
│   │   └── InsightsPage.tsx   # Search & insights
│   ├── hooks/
│   │   ├── usePayors.ts       # Sample payor data (8 major insurers)
│   │   └── useHospitals.ts    # Providence facilities data
│   ├── types/
│   │   └── healthcare-contract.ts  # TypeScript interfaces
│   └── App.tsx                # Router configuration
├── dist/                      # Production build output
├── vite.config.ts            # Vite configuration (port 3000)
├── package.json              # Dependencies and scripts
└── index.html               # Entry HTML file
```

---

## Key Features Implemented

### ✅ **Upload Page Sections**
1. **Basic Contract Information** - Name, type, description, status
2. **Payor Organization** - 8 sample payors (BCBS, Aetna, Cigna, etc.)
3. **Contract Terms & Dates** - Start/end dates, auto-renewal
4. **Providence Contact Information** - Contact person & signer details
5. **Facilities & Additional Details** - Hospital selection, financial classes

### ✅ **Working Routes**
- `/` → Redirects to `/login`
- `/login` → Login page (entry point)
- `/dashboard` → Dashboard
- `/upload` → Enhanced upload page with 5 sections
- `/insights` → Search and insights page
- `/administration` → Hospital management

---

## Development Commands Reference

```bash
# Essential Commands
npm run build              # Build production version
npm run lint              # Check code quality
npx tsc --noEmit          # TypeScript check
npx vite --port 3000      # Dev server
python3 -m http.server 3000  # Serve static files (from dist/)

# Debugging Commands
lsof -i :3000            # Check port usage
pkill -f vite            # Kill Vite processes
curl -I http://localhost:3000  # Test server response

# Quick Health Check
ls -la dist/             # Verify build output exists
npm ls                   # Check installed dependencies
```

---

## Performance Notes

- **Python HTTP Server**: Fastest startup (~2 seconds)
- **Vite Dev Server**: Slower startup (~10-30 seconds) but has hot reload
- **Vite Preview**: Medium startup (~5-10 seconds) for production testing

---

## For Future Copilot Sessions

### 🎯 **Priority Order for Server Issues:**

1. **First try**: Python HTTP server method (fastest)
2. **If need hot reload**: Vite dev server with explicit port
3. **If all else fails**: Check TypeScript errors and rebuild

### 🔧 **Common Debugging Steps:**

1. Check current directory: `pwd`
2. Kill existing processes: `pkill -f vite`
3. Verify build exists: `ls -la dist/`
4. Test with Python server: `python3 -m http.server 3000`

### 📝 **Key File Locations:**

- **Main Upload Page**: `src/pages/UploadPage.tsx`
- **Router Config**: `src/App.tsx`
- **Sample Data**: `src/hooks/usePayors.ts`, `src/hooks/useHospitals.ts`
- **Build Output**: `dist/`
- **Config**: `vite.config.ts`

---

## Success Indicators

✅ **Server Working**: HTTP 200 response from `curl -I http://localhost:3000`  
✅ **App Loading**: Can access http://localhost:3000/upload  
✅ **Features Working**: All 5 upload sections visible and functional  
✅ **Data Loading**: Payor dropdown shows 8 sample insurers  
✅ **Navigation**: Can navigate between login → dashboard → upload

---

*Last Updated: August 2, 2025*  
*Created for: Healthcare Contract Management Solution*

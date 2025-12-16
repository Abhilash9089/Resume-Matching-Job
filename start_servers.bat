@echo off
echo Starting Resume Search System servers...

echo.
echo Starting Node.js backend...
start cmd /k "cd backend && npm run dev"

timeout /t 3 /nobreak > nul

echo.
echo Starting React frontend...
start cmd /k "cd frontend && npm start"

echo.
echo Servers are starting...
echo Backend: http://localhost:8000
echo Frontend: http://localhost:3000
echo.
echo Make sure MongoDB is running!
echo Press any key to exit...
pause > nul
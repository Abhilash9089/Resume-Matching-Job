# Resume Search & Job Matching System

A production-ready MERN stack application for uploading, parsing, and intelligently matching resumes with job postings using real algorithmic matching (no fake AI).

## 🚀 Features

- **Resume Upload & Processing**: Upload PDF/DOCX files with automatic text extraction
- **Intelligent Job Matching**: Real weighted scoring algorithm (Skills 50%, Experience 30%, Education 20%)
- **Advanced Search**: Full-text search with filters and pagination
- **RESTful API**: Complete API with JWT authentication, rate limiting, and validation
- **Modern UI**: React frontend with Tailwind CSS
- **Production Ready**: Security middleware, error handling, file validation

## 📋 Tech Stack

### Backend (Node.js/Express)
- **Express.js** - Web framework
- **SQLite** - Database with Sequelize ORM
- **JWT** - Authentication & authorization
- **Multer** - File upload handling
- **PDF-Parse & Mammoth** - Document text extraction
- **Bcrypt** - Password hashing
- **Helmet & CORS** - Security middleware

### Frontend (React)
- **React 18** - UI framework
- **Tailwind CSS** - Styling
- **Axios** - API communication
- **React Router** - Navigation

## 🛠️ How to Run

### Prerequisites
- **Node.js 16+** and npm

### Installation & Setup

1. **Install dependencies**
   ```bash
   npm install
   cd backend && npm install
   cd ../frontend && npm install
   ```

2. **Start the application**
   ```bash
   # Start backend (from root directory)
   cd backend && npm run dev
   
   # Start frontend (from root directory, new terminal)
   cd frontend && npm start
   ```

3. **Access the application**
   - **Frontend**: http://localhost:3000
   - **Backend API**: http://localhost:4000/api
   - **Health Check**: http://localhost:4000/api/health

## 👤 Demo Account

- **Username**: `demo`
- **Password**: `demo123`
- **Email**: `demo@example.com`

## 🧪 Testing the System

### Step 1: Login/Register
1. Go to http://localhost:3000
2. Login with demo/demo123 OR create a new account

### Step 2: Upload Resumes
1. Click "Upload Resumes"
2. Fill candidate information (name, email, phone)
3. Upload PDF/DOCX files or use `sample_resume.txt`
4. System automatically extracts skills and experience

### Step 3: Create Jobs
1. Click "Jobs" → "Create Job"
2. Fill job details with required skills
3. Set experience level and salary range

### Step 4: Test Matching
1. Click "Find Matches" on any job
2. View ranked candidates with detailed scores
3. See evidence snippets explaining matches

### Step 5: Search Candidates
1. Click "Search"
2. Try advanced queries like "React developer with Node.js"
3. Filter by skills and experience

## 📚 API Documentation

### Authentication Endpoints
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user profile
- `PUT /api/auth/profile` - Update user profile
- `POST /api/auth/change-password` - Change password

### Resume Endpoints
- `GET /api/resumes` - List resumes with pagination & search (?q=, ?limit=, ?offset=)
- `POST /api/resumes` - Upload resume file (multipart/form-data)
- `GET /api/resumes/:id` - Get resume details
- `PUT /api/resumes/:id` - Update resume information
- `DELETE /api/resumes/:id` - Delete resume
- `POST /api/resumes/search` - Advanced resume search

### Job Endpoints
- `GET /api/jobs` - List jobs with pagination & filters
- `POST /api/jobs` - Create new job posting
- `GET /api/jobs/:id` - Get job details
- `PUT /api/jobs/:id` - Update job posting
- `DELETE /api/jobs/:id` - Delete job posting
- `POST /api/jobs/:id/match` - Find matching candidates for job
- `GET /api/jobs/:id/matches` - Get existing matches for job

### Example Requests

**Register User**
```bash
curl -X POST http://localhost:8000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username": "johndoe", "email": "john@example.com", "password": "password123"}'
```

**Login**
```bash
curl -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username": "johndoe", "password": "password123"}'
```

**Upload Resume**
```bash
curl -X POST http://localhost:8000/api/resumes \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "file=@resume.pdf" \
  -F "name=John Doe" \
  -F "email=john@example.com"
```

**Create Job**
```bash
curl -X POST http://localhost:8000/api/jobs \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Senior React Developer",
    "company": "Tech Corp",
    "description": "We are looking for an experienced React developer...",
    "requirements": "5+ years React experience, TypeScript, Node.js",
    "requiredSkills": ["React", "TypeScript", "Node.js"],
    "experienceLevel": "senior"
  }'
```

**Match Candidates to Job**
```bash
curl -X POST http://localhost:8000/api/jobs/JOB_ID/match \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"limit": 10, "minScore": 0.3}'
```

## 🧪 Testing

### Manual Testing Steps
1. Register a new user account
2. Upload several resume files (PDF/DOCX)
3. Create job postings with different requirements
4. Run job matching to see ranked candidates
5. Test search and filtering functionality

### API Testing
Visit http://localhost:8000/api/health to check backend status.

## 🚨 Troubleshooting

### Common Issues

1. **MongoDB Connection Error**
   - Ensure MongoDB is running: `mongod`
   - Check connection string in `.env` file
   - For Atlas: verify network access and credentials

2. **File Upload Issues**
   - Check file size (max 10MB)
   - Ensure file format is PDF or DOCX
   - Verify uploads directory exists and has write permissions

3. **Authentication Errors**
   - Check JWT_SECRET in `.env` file
   - Verify token is being sent in Authorization header
   - Clear localStorage and re-login if needed

4. **CORS Errors**
   - Backend has CORS enabled for localhost:3000
   - Update CORS_ORIGIN in `.env` for different frontend URL

## 🚀 Deployment

### Backend (Render/Railway)
1. Create new Web Service
2. Connect GitHub repository
3. Set build command: `npm install`
4. Set start command: `npm start`
5. Add environment variables:
   - `NODE_ENV=production`
   - `MONGODB_URI=your_mongodb_connection_string`
   - `JWT_SECRET=your_secure_jwt_secret`

### Frontend (Vercel/Netlify)
1. Connect repository
2. Set build command: `npm run build`
3. Set output directory: `build`
4. Update `REACT_APP_API_URL` to your backend URL

## 🎯 Real-World Features Implemented

✅ **Weighted Matching Algorithm** - Skills (50%), Experience (30%), Education (20%)  
✅ **Document Processing** - PDF/DOCX text extraction with structured data parsing  
✅ **Skill Detection** - 100+ common technical and soft skills recognition  
✅ **Experience Analysis** - Years calculation and level matching  
✅ **Education Scoring** - Degree level and field relevance scoring  
✅ **Evidence Snippets** - Detailed match explanations with confidence scores  
✅ **Production Security** - Rate limiting, input validation, file type checking  
✅ **Database Optimization** - MongoDB indexes for fast search and filtering  
✅ **Error Handling** - Comprehensive error responses and logging  
✅ **File Management** - Secure upload handling with cleanup on errors  

## 📊 Project Structure

```
Resume-Search-System/
├── backend/                    # Node.js/Express API
│   ├── config/                # Database configuration
│   ├── middleware/            # Auth, upload, error handling
│   ├── models/               # MongoDB schemas
│   ├── routes/               # API endpoints
│   ├── utils/                # File processing & matching engine
│   ├── uploads/              # Uploaded resume files
│   ├── server.js             # Express server
│   └── package.json          # Dependencies
├── frontend/                  # React application
│   ├── src/
│   │   ├── components/       # React components
│   │   ├── services/         # API service layer
│   │   └── App.js           # Main app component
│   ├── package.json         # Dependencies
│   └── tailwind.config.js   # Tailwind setup
└── README.md                # This file
```

## 🏆 Interview-Ready Features

This project demonstrates:
- **Full-stack MERN development** with production patterns
- **Real algorithmic problem solving** (no fake AI claims)
- **Database design** with proper indexing and relationships
- **Security best practices** with authentication and validation
- **File processing** with error handling and cleanup
- **API design** following REST principles
- **Modern frontend** with responsive design
- **Deployment readiness** with environment configuration

Perfect for showcasing technical skills in interviews and hackathons! 🎉

---

**Built as a Real-World MERN Stack Resume Matching System**  
*Honest Technology • Production Ready • Interview Safe*
## 📚
 API Documentation

### Authentication Endpoints
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user profile
- `PUT /api/auth/profile` - Update user profile
- `POST /api/auth/change-password` - Change password

### Resume Endpoints
- `GET /api/resumes` - List resumes with pagination & search
- `POST /api/resumes` - Upload resume file (multipart/form-data)
- `GET /api/resumes/:id` - Get resume details
- `PUT /api/resumes/:id` - Update resume information
- `DELETE /api/resumes/:id` - Delete resume
- `POST /api/resumes/search` - Advanced resume search

### Job Endpoints
- `GET /api/jobs` - List jobs with pagination & filters
- `POST /api/jobs` - Create new job posting
- `GET /api/jobs/:id` - Get job details
- `PUT /api/jobs/:id` - Update job posting
- `DELETE /api/jobs/:id` - Delete job posting
- `POST /api/jobs/:id/match` - Find matching candidates for job
- `GET /api/jobs/:id/matches` - Get existing matches for job

## 🚀 Production Deployment

### Backend (Render/Railway/Heroku)
1. Create new Web Service
2. Connect GitHub repository
3. Set build command: `cd backend && npm install`
4. Set start command: `cd backend && npm start`
5. Add environment variables:
   ```
   NODE_ENV=production
   MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/resume_search
   JWT_SECRET=your_super_secure_jwt_secret_key_here
   CORS_ORIGIN=https://your-frontend-domain.com
   ```

### Frontend (Vercel/Netlify)
1. Connect repository
2. Set build command: `cd frontend && npm run build`
3. Set output directory: `frontend/build`
4. Add environment variable:
   ```
   REACT_APP_API_URL=https://your-backend-domain.com/api
   ```

### Database (MongoDB Atlas)
1. Create free cluster at https://cloud.mongodb.com
2. Configure network access and database user
3. Get connection string and add to backend environment

## 🔧 System Architecture

```
Frontend (React)     Backend (Node.js/Express)     Database (MongoDB)
     ↓                        ↓                          ↓
Port 3000           ←→    Port 8000              ←→   Port 27017
- User Interface           - REST API                  - Data Storage
- Authentication UI        - JWT Authentication        - User Data
- File Upload              - File Processing           - Resume Data
- Job Management           - Matching Algorithm        - Job Data
- Search Interface         - Security Middleware       - Match Results
```

## 🎯 Real-World Features

### Intelligent Matching Algorithm
- **Skills Matching (50% weight)**: Exact matches, synonyms, and similarity scoring
- **Experience Matching (30% weight)**: Years of experience vs job requirements
- **Education Matching (20% weight)**: Degree level and field relevance
- **Evidence Generation**: Detailed explanations for each match
- **Recommendations**: Suggestions for improving matches

### File Processing
- **PDF Extraction**: Using pdf-parse library
- **DOCX Extraction**: Using mammoth library
- **Skill Detection**: 100+ technical and soft skills recognition
- **Experience Parsing**: Years, companies, positions extraction
- **Education Parsing**: Degrees, institutions, graduation years
- **Contact Extraction**: Email, phone number detection

### Security Features
- **JWT Authentication**: Secure token-based auth
- **Password Hashing**: Bcrypt with 12 rounds
- **Rate Limiting**: 100 requests per 15 minutes
- **Input Validation**: Express-validator on all endpoints
- **File Validation**: Type, size, and content checks
- **CORS Protection**: Configurable origin restrictions
- **Security Headers**: Helmet.js implementation

## 🏆 Interview & Portfolio Ready

This project demonstrates:
- **Full-Stack MERN Development** with production patterns
- **Real Algorithm Implementation** (no fake AI claims)
- **Database Design & Optimization** with proper indexing
- **Security Best Practices** with authentication and validation
- **File Processing & Text Analysis** with structured data extraction
- **RESTful API Design** following industry standards
- **Modern Frontend Development** with React and responsive design
- **Production Deployment** with proper configuration management

## 📊 Project Structure

```
Resume-Search-System/
├── backend/                    # Node.js/Express API
│   ├── config/                # Database configuration
│   ├── middleware/            # Auth, upload, error handling
│   ├── models/               # MongoDB schemas
│   ├── routes/               # API endpoints
│   ├── utils/                # File processing & matching engine
│   ├── uploads/              # Uploaded resume files
│   ├── server.js             # Express server
│   └── package.json          # Dependencies
├── frontend/                  # React application
│   ├── src/
│   │   ├── components/       # React components
│   │   ├── services/         # API service layer
│   │   └── App.js           # Main app component
│   ├── package.json         # Dependencies
│   └── tailwind.config.js   # Tailwind setup
├── sample_resume.txt         # Sample resume for testing
├── start_servers.bat         # Quick start script
└── README.md                # This file
```

## 🚨 Troubleshooting

### Common Issues

1. **MongoDB Connection Error**
   - Ensure MongoDB is running: `mongod`
   - Check connection string in `.env` file
   - For Atlas: verify network access and credentials

2. **File Upload Issues**
   - Check file size (max 10MB)
   - Ensure file format is PDF, DOCX, or TXT
   - Verify uploads directory exists and has write permissions

3. **Authentication Errors**
   - Check JWT_SECRET in `.env` file
   - Verify token is being sent in Authorization header
   - Clear localStorage and re-login if needed

4. **CORS Errors**
   - Backend has CORS enabled for localhost:3000
   - Update CORS_ORIGIN in `.env` for different frontend URL

## 📞 Support

If you encounter any issues:
1. Check that all services are running (MongoDB, Backend, Frontend)
2. Verify environment variables in `backend/.env`
3. Check browser console for frontend errors
4. Check backend logs for API errors
5. Test API endpoints directly with curl

---



# 1. Install dependencies
npm install
cd backend && npm install
cd ../frontend && npm install

# 2. Start backend
cd backend && npm run dev

# 3. Start frontend (new terminal)
cd frontend && npm start

# 4. Access at http://localhost:3000




**Resume Search & Job Matching System**  
*Production-Ready MERN Stack Application*  
*Real Technology • No Fake AI • Interview Safe*
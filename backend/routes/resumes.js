const express = require('express');
const { body, query, validationResult } = require('express-validator');
const { Resume } = require('../models');
const { auth, optionalAuth } = require('../middleware/auth');
const { uploadMiddleware } = require('../middleware/upload');
const FileProcessor = require('../utils/fileProcessor');
const path = require('path');
const fs = require('fs').promises;
const { Op } = require('sequelize');

const router = express.Router();

// @route   POST /api/resumes
// @desc    Upload and process a resume
// @access  Private
router.post('/', [
  auth,
  uploadMiddleware,
  body('name')
    .notEmpty()
    .withMessage('Name is required')
    .isLength({ max: 100 })
    .withMessage('Name cannot exceed 100 characters'),
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('phone')
    .optional()
    .isLength({ max: 20 })
    .withMessage('Phone cannot exceed 20 characters')
], async (req, res, next) => {
  try {
    // Check validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      // Clean up uploaded file if validation fails
      if (req.file) {
        await fs.unlink(req.file.path).catch(console.error);
      }
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array().map(err => err.msg)
      });
    }

    const { name, email, phone } = req.body;
    const file = req.file;

    // Check if resume with same email already exists
    const existingResume = await Resume.findOne({ 
      where: { 
        email, 
        uploadedBy: req.user.id 
      } 
    });
    if (existingResume) {
      // Clean up uploaded file
      await fs.unlink(file.path).catch(console.error);
      return res.status(400).json({
        error: 'Resume already exists',
        details: ['A resume with this email already exists in your account']
      });
    }

    // Process file first
    let extractedText = '';
    let skills = [];
    let experience = {};
    let education = [];
    let processingStatus = 'processed';
    let processingError = null;

    try {
      // Extract text from file
      extractedText = await FileProcessor.extractText(file.path, file.mimetype);
      const cleanText = FileProcessor.cleanText(extractedText);

      // Extract structured information
      skills = FileProcessor.extractSkills(cleanText);
      experience = FileProcessor.extractExperience(cleanText);
      education = FileProcessor.extractEducation(cleanText);
      const contactInfo = FileProcessor.extractContactInfo(cleanText);

      // Update contact info if not provided
      if (!phone && contactInfo.phone) {
        phone = contactInfo.phone;
      }

      extractedText = cleanText;
    } catch (processingErr) {
      console.error('File processing error:', processingErr);
      processingStatus = 'failed';
      processingError = processingErr.message;
      extractedText = 'Failed to extract text from file';
    }

    // Create resume record with processed data
    const resume = await Resume.create({
      name,
      email,
      phone,
      fileName: file.originalname,
      filePath: file.path,
      fileSize: file.size,
      fileType: file.mimetype,
      extractedText,
      skills,
      experience,
      education,
      uploadedBy: req.user.id,
      processingStatus,
      processingError
    });

    res.status(201).json({
      message: processingStatus === 'processed' ? 
        'Resume uploaded and processed successfully' : 
        'Resume uploaded but processing failed',
      resume: {
        id: resume.id,
        name: resume.name,
        email: resume.email,
        phone: resume.phone,
        fileName: resume.fileName,
        fileSize: resume.fileSize,
        skills: resume.skills,
        experience: resume.experience,
        education: resume.education,
        processingStatus: resume.processingStatus,
        processingError: resume.processingError,
        createdAt: resume.createdAt
      },
      warning: processingStatus === 'failed' ? 'File processing failed. The resume was saved but text extraction failed.' : null
    });
  } catch (error) {
    // Clean up uploaded file on error
    if (req.file) {
      await fs.unlink(req.file.path).catch(console.error);
    }
    next(error);
  }
});

// @route   GET /api/resumes
// @desc    Get resumes with search and pagination
// @access  Private
router.get('/', [
  auth,
  query('q')
    .optional()
    .isLength({ max: 100 })
    .withMessage('Search query cannot exceed 100 characters'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  query('offset')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Offset must be a non-negative integer'),
  query('skills')
    .optional()
    .isLength({ max: 200 })
    .withMessage('Skills filter cannot exceed 200 characters'),
  query('experience')
    .optional()
    .isInt({ min: 0, max: 50 })
    .withMessage('Experience must be between 0 and 50 years')
], async (req, res, next) => {
  try {
    // Check validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array().map(err => err.msg)
      });
    }

    const { 
      q, 
      limit = 20, 
      offset = 0, 
      skills, 
      experience 
    } = req.query;

    // Build where clause
    const whereClause = { uploadedBy: req.user.id };

    // Text search (simplified for SQLite)
    if (q) {
      whereClause[Op.or] = [
        { name: { [Op.like]: `%${q}%` } },
        { extractedText: { [Op.like]: `%${q}%` } }
      ];
    }

    // Skills filter (JSON search for SQLite)
    if (skills) {
      const skillsArray = skills.split(',').map(s => s.trim());
      // For SQLite JSON search, we'll use a simple text search in the JSON field
      whereClause.skills = { [Op.like]: `%${skillsArray[0]}%` };
    }

    // Experience filter (JSON path search)
    if (experience) {
      // For SQLite, we'll need to use raw SQL or simplify this
      // For now, let's skip this filter or implement it differently
    }

    // Execute query with pagination
    const { count, rows: resumes } = await Resume.findAndCountAll({
      where: whereClause,
      attributes: { exclude: ['extractedText', 'filePath'] }, // Exclude large fields
      order: [['createdAt', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    const total = count;

    res.json({
      resumes: resumes.map(resume => ({
        id: resume.id,
        name: resume.name,
        email: resume.email,
        phone: resume.phone,
        fileName: resume.fileName,
        fileSize: resume.fileSize,
        skills: resume.skills,
        experience: resume.experience,
        education: resume.education,
        processingStatus: resume.processingStatus,
        createdAt: resume.createdAt
      })),
      pagination: {
        total,
        limit: parseInt(limit),
        offset: parseInt(offset),
        hasMore: (parseInt(offset) + parseInt(limit)) < total
      }
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/resumes/:id
// @desc    Get a specific resume
// @access  Private
router.get('/:id', auth, async (req, res, next) => {
  try {
    const resume = await Resume.findOne({
      where: {
        id: req.params.id,
        uploadedBy: req.user.id
      }
    });

    if (!resume) {
      return res.status(404).json({
        error: 'Resume not found',
        details: ['The requested resume does not exist or you do not have access to it']
      });
    }

    res.json({
      resume: {
        id: resume.id,
        name: resume.name,
        email: resume.email,
        phone: resume.phone,
        fileName: resume.fileName,
        fileSize: resume.fileSize,
        fileType: resume.fileType,
        extractedText: resume.extractedText,
        skills: resume.skills,
        experience: resume.experience,
        education: resume.education,
        processingStatus: resume.processingStatus,
        processingError: resume.processingError,
        createdAt: resume.createdAt,
        updatedAt: resume.updatedAt
      }
    });
  } catch (error) {
    next(error);
  }
});

// @route   PUT /api/resumes/:id
// @desc    Update resume information
// @access  Private
router.put('/:id', [
  auth,
  body('name')
    .optional()
    .isLength({ max: 100 })
    .withMessage('Name cannot exceed 100 characters'),
  body('email')
    .optional()
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('phone')
    .optional()
    .isLength({ max: 20 })
    .withMessage('Phone cannot exceed 20 characters'),
  body('skills')
    .optional()
    .isArray()
    .withMessage('Skills must be an array'),
  body('skills.*')
    .optional()
    .isLength({ max: 50 })
    .withMessage('Each skill cannot exceed 50 characters')
], async (req, res, next) => {
  try {
    // Check validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array().map(err => err.msg)
      });
    }

    const { name, email, phone, skills } = req.body;
    const updates = {};

    if (name !== undefined) updates.name = name;
    if (email !== undefined) updates.email = email;
    if (phone !== undefined) updates.phone = phone;
    if (skills !== undefined) updates.skills = skills;

    const [updatedRowsCount] = await Resume.update(updates, {
      where: { id: req.params.id, uploadedBy: req.user.id }
    });

    if (updatedRowsCount === 0) {
      return res.status(404).json({
        error: 'Resume not found',
        details: ['The requested resume does not exist or you do not have access to it']
      });
    }

    const resume = await Resume.findByPk(req.params.id);

    res.json({
      message: 'Resume updated successfully',
      resume: {
        id: resume.id,
        name: resume.name,
        email: resume.email,
        phone: resume.phone,
        fileName: resume.fileName,
        skills: resume.skills,
        experience: resume.experience,
        education: resume.education,
        processingStatus: resume.processingStatus,
        updatedAt: resume.updatedAt
      }
    });
  } catch (error) {
    next(error);
  }
});

// @route   DELETE /api/resumes/:id
// @desc    Delete a resume
// @access  Private
router.delete('/:id', auth, async (req, res, next) => {
  try {
    const resume = await Resume.findOne({
      where: {
        id: req.params.id,
        uploadedBy: req.user.id
      }
    });

    if (!resume) {
      return res.status(404).json({
        error: 'Resume not found',
        details: ['The requested resume does not exist or you do not have access to it']
      });
    }

    // Delete the file from filesystem
    try {
      await fs.unlink(resume.filePath);
    } catch (fileError) {
      console.error('Error deleting file:', fileError);
      // Continue with database deletion even if file deletion fails
    }

    // Delete from database
    await Resume.destroy({
      where: { id: req.params.id }
    });

    res.json({
      message: 'Resume deleted successfully'
    });
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/resumes/search
// @desc    Advanced resume search
// @access  Private
router.post('/search', [
  auth,
  body('query')
    .notEmpty()
    .withMessage('Search query is required')
    .isLength({ max: 200 })
    .withMessage('Query cannot exceed 200 characters'),
  body('filters')
    .optional()
    .isObject()
    .withMessage('Filters must be an object'),
  body('limit')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('Limit must be between 1 and 50')
], async (req, res, next) => {
  try {
    // Check validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array().map(err => err.msg)
      });
    }

    const { query: searchQuery, filters = {}, limit = 10 } = req.body;

    // Build SQLite query
    const whereClause = { 
      uploadedBy: req.user.id,
      [Op.or]: [
        { name: { [Op.like]: `%${searchQuery}%` } },
        { extractedText: { [Op.like]: `%${searchQuery}%` } }
      ]
    };

    // Apply filters (simplified for SQLite)
    if (filters.skills && Array.isArray(filters.skills)) {
      // Simple JSON search for skills
      whereClause.skills = { [Op.like]: `%${filters.skills[0]}%` };
    }

    // Execute search
    const resumes = await Resume.findAll({
      where: whereClause,
      attributes: { exclude: ['extractedText', 'filePath'] },
      order: [['createdAt', 'DESC']],
      limit: parseInt(limit)
    });

    res.json({
      query: searchQuery,
      results: resumes.map(resume => ({
        id: resume.id,
        name: resume.name,
        email: resume.email,
        phone: resume.phone,
        skills: resume.skills,
        experience: resume.experience,
        education: resume.education,
        relevanceScore: 1.0, // Simplified for SQLite
        createdAt: resume.createdAt
      })),
      total: resumes.length
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
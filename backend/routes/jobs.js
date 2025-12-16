const express = require('express');
const { body, query, validationResult } = require('express-validator');
const Job = require('../models/Job');
const Resume = require('../models/Resume');
const JobMatch = require('../models/JobMatch');
const { auth } = require('../middleware/auth');
const MatchingEngine = require('../utils/matchingEngine');

const router = express.Router();

// @route   POST /api/jobs
// @desc    Create a new job posting
// @access  Private
router.post('/', [
  auth,
  body('title')
    .notEmpty()
    .withMessage('Job title is required')
    .isLength({ max: 100 })
    .withMessage('Title cannot exceed 100 characters'),
  body('company')
    .notEmpty()
    .withMessage('Company name is required')
    .isLength({ max: 100 })
    .withMessage('Company name cannot exceed 100 characters'),
  body('description')
    .notEmpty()
    .withMessage('Job description is required')
    .isLength({ max: 5000 })
    .withMessage('Description cannot exceed 5000 characters'),
  body('requirements')
    .notEmpty()
    .withMessage('Job requirements are required')
    .isLength({ max: 3000 })
    .withMessage('Requirements cannot exceed 3000 characters'),
  body('location')
    .optional()
    .isLength({ max: 100 })
    .withMessage('Location cannot exceed 100 characters'),
  body('jobType')
    .optional()
    .isIn(['full-time', 'part-time', 'contract', 'internship', 'freelance'])
    .withMessage('Invalid job type'),
  body('experienceLevel')
    .optional()
    .isIn(['entry', 'mid', 'senior', 'lead', 'executive'])
    .withMessage('Invalid experience level'),
  body('requiredSkills')
    .optional()
    .isArray()
    .withMessage('Required skills must be an array'),
  body('preferredSkills')
    .optional()
    .isArray()
    .withMessage('Preferred skills must be an array'),
  body('salaryRange.min')
    .optional()
    .isNumeric()
    .withMessage('Minimum salary must be a number'),
  body('salaryRange.max')
    .optional()
    .isNumeric()
    .withMessage('Maximum salary must be a number')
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
      title,
      company,
      description,
      requirements,
      location,
      jobType,
      experienceLevel,
      requiredSkills,
      preferredSkills,
      salaryRange,
      benefits,
      applicationDeadline
    } = req.body;

    // Create job
    const job = new Job({
      title,
      company,
      description,
      requirements,
      location,
      jobType,
      experienceLevel,
      requiredSkills: requiredSkills || [],
      preferredSkills: preferredSkills || [],
      salaryRange,
      benefits: benefits || [],
      applicationDeadline: applicationDeadline ? new Date(applicationDeadline) : null,
      createdBy: req.user._id
    });

    await job.save();

    res.status(201).json({
      message: 'Job created successfully',
      job: {
        id: job._id,
        title: job.title,
        company: job.company,
        description: job.description,
        requirements: job.requirements,
        location: job.location,
        jobType: job.jobType,
        experienceLevel: job.experienceLevel,
        requiredSkills: job.requiredSkills,
        preferredSkills: job.preferredSkills,
        salaryRange: job.salaryRange,
        salaryDisplay: job.salaryDisplay,
        benefits: job.benefits,
        applicationDeadline: job.applicationDeadline,
        isActive: job.isActive,
        createdAt: job.createdAt
      }
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/jobs
// @desc    Get jobs with search and pagination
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
  query('company')
    .optional()
    .isLength({ max: 100 })
    .withMessage('Company filter cannot exceed 100 characters'),
  query('location')
    .optional()
    .isLength({ max: 100 })
    .withMessage('Location filter cannot exceed 100 characters'),
  query('jobType')
    .optional()
    .isIn(['full-time', 'part-time', 'contract', 'internship', 'freelance'])
    .withMessage('Invalid job type filter'),
  query('experienceLevel')
    .optional()
    .isIn(['entry', 'mid', 'senior', 'lead', 'executive'])
    .withMessage('Invalid experience level filter')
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
      company,
      location,
      jobType,
      experienceLevel
    } = req.query;

    // Build query
    const query = { isActive: true };

    // Text search
    if (q) {
      query.$text = { $search: q };
    }

    // Filters
    if (company) {
      query.company = { $regex: company, $options: 'i' };
    }

    if (location) {
      query.location = { $regex: location, $options: 'i' };
    }

    if (jobType) {
      query.jobType = jobType;
    }

    if (experienceLevel) {
      query.experienceLevel = experienceLevel;
    }

    // Execute query with pagination
    const jobs = await Job.find(query)
      .populate('createdBy', 'username firstName lastName')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(parseInt(offset));

    // Get total count for pagination
    const total = await Job.countDocuments(query);

    res.json({
      jobs: jobs.map(job => ({
        id: job._id,
        title: job.title,
        company: job.company,
        description: job.description.substring(0, 200) + '...', // Truncate for list view
        location: job.location,
        jobType: job.jobType,
        experienceLevel: job.experienceLevel,
        requiredSkills: job.requiredSkills,
        salaryDisplay: job.salaryDisplay,
        applicationDeadline: job.applicationDeadline,
        createdBy: job.createdBy,
        createdAt: job.createdAt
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

// @route   GET /api/jobs/:id
// @desc    Get a specific job
// @access  Private
router.get('/:id', auth, async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.id)
      .populate('createdBy', 'username firstName lastName email');

    if (!job) {
      return res.status(404).json({
        error: 'Job not found',
        details: ['The requested job does not exist']
      });
    }

    res.json({
      job: {
        id: job._id,
        title: job.title,
        company: job.company,
        description: job.description,
        requirements: job.requirements,
        location: job.location,
        jobType: job.jobType,
        experienceLevel: job.experienceLevel,
        requiredSkills: job.requiredSkills,
        preferredSkills: job.preferredSkills,
        salaryRange: job.salaryRange,
        salaryDisplay: job.salaryDisplay,
        benefits: job.benefits,
        applicationDeadline: job.applicationDeadline,
        isActive: job.isActive,
        createdBy: job.createdBy,
        createdAt: job.createdAt,
        updatedAt: job.updatedAt
      }
    });
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/jobs/:id/match
// @desc    Find matching candidates for a job
// @access  Private
router.post('/:id/match', [
  auth,
  body('limit')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('Limit must be between 1 and 50'),
  body('minScore')
    .optional()
    .isFloat({ min: 0, max: 1 })
    .withMessage('Minimum score must be between 0 and 1')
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

    const { limit = 10, minScore = 0.1 } = req.body;

    // Get the job
    const job = await Job.findById(req.params.id);
    if (!job) {
      return res.status(404).json({
        error: 'Job not found',
        details: ['The requested job does not exist']
      });
    }

    // Get all processed resumes
    const resumes = await Resume.find({
      processingStatus: 'processed'
    });

    if (resumes.length === 0) {
      return res.json({
        message: 'No processed resumes found',
        matches: [],
        job: {
          id: job._id,
          title: job.title,
          company: job.company
        }
      });
    }

    // Find matching candidates
    const matches = await MatchingEngine.findCandidatesForJob(
      job,
      resumes,
      req.user._id,
      { limit, minScore }
    );

    res.json({
      message: `Found ${matches.length} matching candidates`,
      matches: matches.map(match => ({
        id: match._id,
        overallScore: match.overallScore,
        skillsScore: match.skillsScore,
        experienceScore: match.experienceScore,
        educationScore: match.educationScore,
        matchedSkills: match.matchedSkills,
        missingSkills: match.missingSkills,
        evidenceSnippets: match.evidenceSnippets,
        recommendations: match.recommendations,
        matchRank: match.matchRank,
        resume: {
          id: match.resume._id,
          name: match.resume.name,
          email: match.resume.email,
          phone: match.resume.phone,
          skills: match.resume.skills,
          experience: match.resume.experience,
          education: match.resume.education
        },
        createdAt: match.createdAt
      })),
      job: {
        id: job._id,
        title: job.title,
        company: job.company,
        requiredSkills: job.requiredSkills,
        preferredSkills: job.preferredSkills,
        experienceLevel: job.experienceLevel
      },
      searchCriteria: {
        limit,
        minScore,
        totalResumesSearched: resumes.length
      }
    });
  } catch (error) {
    next(error);
  }
});

// @route   PUT /api/jobs/:id
// @desc    Update a job posting
// @access  Private
router.put('/:id', [
  auth,
  body('title')
    .optional()
    .isLength({ max: 100 })
    .withMessage('Title cannot exceed 100 characters'),
  body('company')
    .optional()
    .isLength({ max: 100 })
    .withMessage('Company name cannot exceed 100 characters'),
  body('description')
    .optional()
    .isLength({ max: 5000 })
    .withMessage('Description cannot exceed 5000 characters'),
  body('requirements')
    .optional()
    .isLength({ max: 3000 })
    .withMessage('Requirements cannot exceed 3000 characters'),
  body('jobType')
    .optional()
    .isIn(['full-time', 'part-time', 'contract', 'internship', 'freelance'])
    .withMessage('Invalid job type'),
  body('experienceLevel')
    .optional()
    .isIn(['entry', 'mid', 'senior', 'lead', 'executive'])
    .withMessage('Invalid experience level')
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

    const updates = req.body;

    // Only allow job creator to update
    const job = await Job.findOneAndUpdate(
      { _id: req.params.id, createdBy: req.user._id },
      updates,
      { new: true, runValidators: true }
    );

    if (!job) {
      return res.status(404).json({
        error: 'Job not found',
        details: ['The requested job does not exist or you do not have permission to update it']
      });
    }

    res.json({
      message: 'Job updated successfully',
      job: {
        id: job._id,
        title: job.title,
        company: job.company,
        description: job.description,
        requirements: job.requirements,
        location: job.location,
        jobType: job.jobType,
        experienceLevel: job.experienceLevel,
        requiredSkills: job.requiredSkills,
        preferredSkills: job.preferredSkills,
        salaryRange: job.salaryRange,
        salaryDisplay: job.salaryDisplay,
        benefits: job.benefits,
        applicationDeadline: job.applicationDeadline,
        isActive: job.isActive,
        updatedAt: job.updatedAt
      }
    });
  } catch (error) {
    next(error);
  }
});

// @route   DELETE /api/jobs/:id
// @desc    Delete a job posting
// @access  Private
router.delete('/:id', auth, async (req, res, next) => {
  try {
    // Only allow job creator to delete
    const job = await Job.findOneAndDelete({
      _id: req.params.id,
      createdBy: req.user._id
    });

    if (!job) {
      return res.status(404).json({
        error: 'Job not found',
        details: ['The requested job does not exist or you do not have permission to delete it']
      });
    }

    // Also delete related job matches
    await JobMatch.deleteMany({ job: job._id });

    res.json({
      message: 'Job deleted successfully'
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/jobs/:id/matches
// @desc    Get existing matches for a job
// @access  Private
router.get('/:id/matches', [
  auth,
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  query('offset')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Offset must be a non-negative integer')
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

    const { limit = 20, offset = 0 } = req.query;

    // Verify job exists
    const job = await Job.findById(req.params.id);
    if (!job) {
      return res.status(404).json({
        error: 'Job not found',
        details: ['The requested job does not exist']
      });
    }

    // Get matches with pagination
    const matches = await JobMatch.find({ job: req.params.id })
      .populate('resume', 'name email phone skills experience education')
      .sort({ overallScore: -1 })
      .limit(parseInt(limit))
      .skip(parseInt(offset));

    const total = await JobMatch.countDocuments({ job: req.params.id });

    res.json({
      matches: matches.map(match => ({
        id: match._id,
        overallScore: match.overallScore,
        skillsScore: match.skillsScore,
        experienceScore: match.experienceScore,
        educationScore: match.educationScore,
        matchedSkills: match.matchedSkills,
        missingSkills: match.missingSkills,
        evidenceSnippets: match.evidenceSnippets,
        recommendations: match.recommendations,
        matchRank: match.matchRank,
        resume: match.resume,
        createdAt: match.createdAt
      })),
      pagination: {
        total,
        limit: parseInt(limit),
        offset: parseInt(offset),
        hasMore: (parseInt(offset) + parseInt(limit)) < total
      },
      job: {
        id: job._id,
        title: job.title,
        company: job.company
      }
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
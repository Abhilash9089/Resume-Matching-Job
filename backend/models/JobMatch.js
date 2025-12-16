const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const JobMatch = sequelize.define('JobMatch', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  jobId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'Jobs',
      key: 'id'
    }
  },
  resumeId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'Resumes',
      key: 'id'
    }
  },
  overallScore: {
    type: DataTypes.FLOAT,
    allowNull: false,
    validate: {
      min: 0,
      max: 1
    }
  },
  skillsScore: {
    type: DataTypes.FLOAT,
    allowNull: false,
    validate: {
      min: 0,
      max: 1
    }
  },
  experienceScore: {
    type: DataTypes.FLOAT,
    allowNull: false,
    validate: {
      min: 0,
      max: 1
    }
  },
  educationScore: {
    type: DataTypes.FLOAT,
    allowNull: false,
    validate: {
      min: 0,
      max: 1
    }
  },
  matchedSkills: {
    type: DataTypes.JSON,
    defaultValue: []
  },
  missingSkills: {
    type: DataTypes.JSON,
    defaultValue: []
  },
  evidenceSnippets: {
    type: DataTypes.JSON,
    defaultValue: []
  },
  recommendations: {
    type: DataTypes.JSON,
    defaultValue: []
  },
  matchRank: {
    type: DataTypes.INTEGER,
    allowNull: true,
    validate: {
      min: 1
    }
  },
  createdBy: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'Users',
      key: 'id'
    }
  }
}, {
  timestamps: true,
  indexes: [
    { fields: ['jobId', 'overallScore'] },
    { fields: ['resumeId', 'overallScore'] },
    { fields: ['jobId', 'resumeId'], unique: true },
    { fields: ['createdAt'] },
    { fields: ['overallScore'] },
    { fields: ['createdBy'] }
  ]
});

// Static method to calculate match score
JobMatch.calculateMatchScore = function(resume, job) {
  // Skills matching (50% weight)
  const skillsScore = JobMatch.calculateSkillsMatch(resume, job);
  
  // Experience matching (30% weight)
  const experienceScore = JobMatch.calculateExperienceMatch(resume, job);
  
  // Education matching (20% weight)
  const educationScore = JobMatch.calculateEducationMatch(resume, job);
  
  // Calculate weighted overall score
  const overallScore = (skillsScore * 0.5) + (experienceScore * 0.3) + (educationScore * 0.2);
  
  return {
    overallScore: Math.round(overallScore * 100) / 100,
    skillsScore: Math.round(skillsScore * 100) / 100,
    experienceScore: Math.round(experienceScore * 100) / 100,
    educationScore: Math.round(educationScore * 100) / 100
  };
};

// Skills matching logic
JobMatch.calculateSkillsMatch = function(resume, job) {
  if (!resume.skills || !job.requiredSkills) return 0;
  
  const resumeSkills = resume.skills.map(skill => skill.toLowerCase().trim());
  const requiredSkills = job.requiredSkills.map(skill => skill.toLowerCase().trim());
  const preferredSkills = (job.preferredSkills || []).map(skill => skill.toLowerCase().trim());
  
  let matchedRequired = 0;
  let matchedPreferred = 0;
  
  // Check required skills matches
  requiredSkills.forEach(reqSkill => {
    const isMatch = resumeSkills.some(resumeSkill => 
      resumeSkill.includes(reqSkill) || 
      reqSkill.includes(resumeSkill) ||
      JobMatch.calculateSimilarity(resumeSkill, reqSkill) > 0.8
    );
    if (isMatch) matchedRequired++;
  });
  
  // Check preferred skills matches
  preferredSkills.forEach(prefSkill => {
    const isMatch = resumeSkills.some(resumeSkill => 
      resumeSkill.includes(prefSkill) || 
      prefSkill.includes(resumeSkill) ||
      JobMatch.calculateSimilarity(resumeSkill, prefSkill) > 0.8
    );
    if (isMatch) matchedPreferred++;
  });
  
  // Calculate score: required skills are more important
  const requiredScore = requiredSkills.length > 0 ? matchedRequired / requiredSkills.length : 1;
  const preferredScore = preferredSkills.length > 0 ? matchedPreferred / preferredSkills.length : 0;
  
  return (requiredScore * 0.8) + (preferredScore * 0.2);
};

// Experience matching logic
JobMatch.calculateExperienceMatch = function(resume, job) {
  const resumeYears = resume.experience?.years || 0;
  
  // Map experience levels to years
  const levelRequirements = {
    'entry': { min: 0, max: 2 },
    'mid': { min: 2, max: 5 },
    'senior': { min: 5, max: 10 },
    'lead': { min: 8, max: 15 },
    'executive': { min: 10, max: 50 }
  };
  
  const jobLevel = job.experienceLevel || 'mid';
  const requirement = levelRequirements[jobLevel];
  
  if (resumeYears >= requirement.min && resumeYears <= requirement.max) {
    return 1.0; // Perfect match
  } else if (resumeYears > requirement.max) {
    // Overqualified - still good but slightly lower score
    return 0.9;
  } else {
    // Underqualified - score based on how close they are
    const gap = requirement.min - resumeYears;
    return Math.max(0, 1 - (gap * 0.2));
  }
};

// Education matching logic
JobMatch.calculateEducationMatch = function(resume, job) {
  if (!resume.education || resume.education.length === 0) {
    return 0.5; // Neutral score if no education info
  }
  
  // Simple education scoring based on degree level
  const degreeScores = {
    'phd': 1.0,
    'doctorate': 1.0,
    'master': 0.9,
    'mba': 0.9,
    'bachelor': 0.8,
    'associate': 0.6,
    'diploma': 0.5,
    'certificate': 0.4
  };
  
  let maxScore = 0;
  resume.education.forEach(edu => {
    const degree = (edu.degree || '').toLowerCase();
    for (const [key, score] of Object.entries(degreeScores)) {
      if (degree.includes(key)) {
        maxScore = Math.max(maxScore, score);
        break;
      }
    }
  });
  
  return maxScore || 0.5; // Default neutral score
};

// Simple string similarity calculation
JobMatch.calculateSimilarity = function(str1, str2) {
  const longer = str1.length > str2.length ? str1 : str2;
  const shorter = str1.length > str2.length ? str2 : str1;
  
  if (longer.length === 0) return 1.0;
  
  const distance = JobMatch.levenshteinDistance(longer, shorter);
  return (longer.length - distance) / longer.length;
};

// Levenshtein distance calculation
JobMatch.levenshteinDistance = function(str1, str2) {
  const matrix = [];
  
  for (let i = 0; i <= str2.length; i++) {
    matrix[i] = [i];
  }
  
  for (let j = 0; j <= str1.length; j++) {
    matrix[0][j] = j;
  }
  
  for (let i = 1; i <= str2.length; i++) {
    for (let j = 1; j <= str1.length; j++) {
      if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }
  
  return matrix[str2.length][str1.length];
};

module.exports = JobMatch;
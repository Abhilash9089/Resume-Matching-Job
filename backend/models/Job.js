const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Job = sequelize.define('Job', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  title: {
    type: DataTypes.STRING(100),
    allowNull: false,
    validate: {
      notEmpty: true,
      len: [1, 100]
    }
  },
  company: {
    type: DataTypes.STRING(100),
    allowNull: false,
    validate: {
      notEmpty: true,
      len: [1, 100]
    }
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: false,
    validate: {
      notEmpty: true,
      len: [1, 5000]
    }
  },
  requirements: {
    type: DataTypes.TEXT,
    allowNull: false,
    validate: {
      notEmpty: true,
      len: [1, 3000]
    }
  },
  location: {
    type: DataTypes.STRING(100),
    allowNull: true
  },
  salaryRange: {
    type: DataTypes.JSON,
    defaultValue: {
      min: null,
      max: null,
      currency: 'USD'
    }
  },
  jobType: {
    type: DataTypes.ENUM('full-time', 'part-time', 'contract', 'internship', 'freelance'),
    defaultValue: 'full-time'
  },
  experienceLevel: {
    type: DataTypes.ENUM('entry', 'mid', 'senior', 'lead', 'executive'),
    defaultValue: 'mid'
  },
  requiredSkills: {
    type: DataTypes.JSON,
    defaultValue: []
  },
  preferredSkills: {
    type: DataTypes.JSON,
    defaultValue: []
  },
  benefits: {
    type: DataTypes.JSON,
    defaultValue: []
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  },
  applicationDeadline: {
    type: DataTypes.DATE,
    allowNull: true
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
    { fields: ['title'] },
    { fields: ['company'] },
    { fields: ['location'] },
    { fields: ['jobType'] },
    { fields: ['experienceLevel'] },
    { fields: ['isActive'] },
    { fields: ['createdAt'] },
    { fields: ['createdBy'] }
  ]
});

// Method for salary display
Job.prototype.getSalaryDisplay = function() {
  if (!this.salaryRange || (!this.salaryRange.min && !this.salaryRange.max)) {
    return 'Salary not specified';
  }
  
  const currency = this.salaryRange.currency || 'USD';
  const min = this.salaryRange.min ? `${currency} ${this.salaryRange.min.toLocaleString()}` : '';
  const max = this.salaryRange.max ? `${currency} ${this.salaryRange.max.toLocaleString()}` : '';
  
  if (min && max) return `${min} - ${max}`;
  if (min) return `From ${min}`;
  if (max) return `Up to ${max}`;
  return 'Salary not specified';
};

// Method to extract skills from description and requirements
Job.prototype.extractSkills = function() {
  const text = `${this.description} ${this.requirements}`.toLowerCase();
  const commonSkills = [
    'javascript', 'python', 'java', 'react', 'node.js', 'angular', 'vue.js',
    'html', 'css', 'sql', 'mongodb', 'postgresql', 'mysql', 'git', 'docker',
    'kubernetes', 'aws', 'azure', 'gcp', 'typescript', 'php', 'ruby', 'go',
    'c++', 'c#', '.net', 'spring', 'django', 'flask', 'express', 'laravel',
    'redux', 'graphql', 'rest api', 'microservices', 'agile', 'scrum',
    'machine learning', 'ai', 'data science', 'tensorflow', 'pytorch'
  ];
  
  const foundSkills = commonSkills.filter(skill => 
    text.includes(skill.toLowerCase())
  );
  
  return [...new Set([...this.requiredSkills, ...foundSkills])];
};

// Method to calculate job complexity score
Job.prototype.getComplexityScore = function() {
  let score = 0;
  
  // Base score from experience level
  const levelScores = {
    'entry': 1,
    'mid': 2,
    'senior': 3,
    'lead': 4,
    'executive': 5
  };
  score += levelScores[this.experienceLevel] || 2;
  
  // Add points for required skills
  score += Math.min(this.requiredSkills.length * 0.2, 2);
  
  // Add points for salary range
  if (this.salaryRange?.max > 100000) score += 1;
  if (this.salaryRange?.max > 150000) score += 1;
  
  return Math.min(score, 10) / 10; // Normalize to 0-1
};

module.exports = Job;
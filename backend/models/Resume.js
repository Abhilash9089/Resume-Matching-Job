const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Resume = sequelize.define('Resume', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  name: {
    type: DataTypes.STRING(100),
    allowNull: false,
    validate: {
      notEmpty: true,
      len: [1, 100]
    }
  },
  email: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      isEmail: true,
      notEmpty: true
    },
    set(value) {
      this.setDataValue('email', value.toLowerCase());
    }
  },
  phone: {
    type: DataTypes.STRING(20),
    allowNull: true
  },
  fileName: {
    type: DataTypes.STRING,
    allowNull: false
  },
  filePath: {
    type: DataTypes.STRING,
    allowNull: false
  },
  fileSize: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  fileType: {
    type: DataTypes.ENUM('application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'),
    allowNull: false
  },
  extractedText: {
    type: DataTypes.TEXT,
    defaultValue: ''
  },
  skills: {
    type: DataTypes.JSON,
    defaultValue: []
  },
  experience: {
    type: DataTypes.JSON,
    defaultValue: {
      years: 0,
      companies: [],
      description: ''
    }
  },
  education: {
    type: DataTypes.JSON,
    defaultValue: []
  },
  location: {
    type: DataTypes.STRING,
    allowNull: true
  },
  uploadedBy: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'Users',
      key: 'id'
    }
  },
  processingStatus: {
    type: DataTypes.ENUM('pending', 'processed', 'failed'),
    defaultValue: 'pending'
  },
  processingError: {
    type: DataTypes.TEXT,
    allowNull: true
  }
}, {
  timestamps: true,
  indexes: [
    { fields: ['email'] },
    { fields: ['uploadedBy'] },
    { fields: ['createdAt'] },
    { fields: ['processingStatus'] }
  ]
});

// Virtual for full name
Resume.prototype.getFullName = function() {
  return this.name;
};

// Method to calculate experience score
Resume.prototype.calculateExperienceScore = function() {
  const years = this.experience?.years || 0;
  if (years >= 10) return 1.0;
  if (years >= 5) return 0.8;
  if (years >= 2) return 0.6;
  if (years >= 1) return 0.4;
  return 0.2;
};

// Method to get skill match score
Resume.prototype.getSkillMatchScore = function(requiredSkills) {
  if (!requiredSkills || !this.skills) return 0;
  
  const resumeSkills = this.skills.map(skill => skill.toLowerCase());
  const required = requiredSkills.map(skill => skill.toLowerCase());
  
  const matches = required.filter(skill => 
    resumeSkills.some(resumeSkill => 
      resumeSkill.includes(skill) || skill.includes(resumeSkill)
    )
  );
  
  return matches.length / required.length;
};

module.exports = Resume;
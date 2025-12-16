const User = require('./User');
const Resume = require('./Resume');
const Job = require('./Job');
const JobMatch = require('./JobMatch');

// Define associations
User.hasMany(Resume, { foreignKey: 'uploadedBy', as: 'resumes' });
Resume.belongsTo(User, { foreignKey: 'uploadedBy', as: 'uploader' });

User.hasMany(Job, { foreignKey: 'createdBy', as: 'jobs' });
Job.belongsTo(User, { foreignKey: 'createdBy', as: 'creator' });

User.hasMany(JobMatch, { foreignKey: 'createdBy', as: 'matches' });
JobMatch.belongsTo(User, { foreignKey: 'createdBy', as: 'creator' });

Job.hasMany(JobMatch, { foreignKey: 'jobId', as: 'matches' });
JobMatch.belongsTo(Job, { foreignKey: 'jobId', as: 'job' });

Resume.hasMany(JobMatch, { foreignKey: 'resumeId', as: 'matches' });
JobMatch.belongsTo(Resume, { foreignKey: 'resumeId', as: 'resume' });

module.exports = {
  User,
  Resume,
  Job,
  JobMatch
};
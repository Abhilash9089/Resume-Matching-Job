const JobMatch = require('../models/JobMatch');

class MatchingEngine {
  
  /**
   * Find and rank candidates for a specific job
   */
  static async findCandidatesForJob(job, resumes, userId, options = {}) {
    const { limit = 10, minScore = 0.1 } = options;
    
    const matches = [];
    
    for (const resume of resumes) {
      try {
        const matchData = await this.calculateDetailedMatch(resume, job);
        
        if (matchData.overallScore >= minScore) {
          // Create or update job match record
          const jobMatch = await JobMatch.findOneAndUpdate(
            { job: job._id, resume: resume._id },
            {
              ...matchData,
              createdBy: userId
            },
            { 
              upsert: true, 
              new: true,
              setDefaultsOnInsert: true
            }
          ).populate('resume', 'name email phone skills experience education');
          
          matches.push(jobMatch);
        }
      } catch (error) {
        console.error(`Error matching resume ${resume._id} to job ${job._id}:`, error);
      }
    }
    
    // Sort by overall score and assign ranks
    matches.sort((a, b) => b.overallScore - a.overallScore);
    
    // Update ranks
    for (let i = 0; i < matches.length; i++) {
      matches[i].matchRank = i + 1;
      await matches[i].save();
    }
    
    return matches.slice(0, limit);
  }

  /**
   * Calculate detailed match between resume and job
   */
  static async calculateDetailedMatch(resume, job) {
    // Calculate individual scores
    const skillsData = this.calculateSkillsMatch(resume, job);
    const experienceScore = this.calculateExperienceMatch(resume, job);
    const educationScore = this.calculateEducationMatch(resume, job);
    
    // Calculate weighted overall score
    const overallScore = (skillsData.score * 0.5) + (experienceScore * 0.3) + (educationScore * 0.2);
    
    // Generate evidence snippets
    const evidenceSnippets = this.generateEvidenceSnippets(resume, job, skillsData);
    
    // Generate recommendations
    const recommendations = this.generateRecommendations(resume, job, skillsData);
    
    return {
      overallScore: Math.round(overallScore * 100) / 100,
      skillsScore: Math.round(skillsData.score * 100) / 100,
      experienceScore: Math.round(experienceScore * 100) / 100,
      educationScore: Math.round(educationScore * 100) / 100,
      matchedSkills: skillsData.matched,
      missingSkills: skillsData.missing,
      evidenceSnippets,
      recommendations
    };
  }

  /**
   * Calculate skills matching with detailed analysis
   */
  static calculateSkillsMatch(resume, job) {
    const resumeSkills = (resume.skills || []).map(skill => skill.toLowerCase().trim());
    const requiredSkills = (job.requiredSkills || []).map(skill => skill.toLowerCase().trim());
    const preferredSkills = (job.preferredSkills || []).map(skill => skill.toLowerCase().trim());
    
    const matched = [];
    const missing = [];
    
    // Check required skills
    requiredSkills.forEach(reqSkill => {
      const matchResult = this.findSkillMatch(reqSkill, resumeSkills);
      if (matchResult.found) {
        matched.push({
          skill: reqSkill,
          confidence: matchResult.confidence
        });
      } else {
        missing.push({
          skill: reqSkill,
          importance: 'required'
        });
      }
    });
    
    // Check preferred skills
    preferredSkills.forEach(prefSkill => {
      const matchResult = this.findSkillMatch(prefSkill, resumeSkills);
      if (matchResult.found) {
        matched.push({
          skill: prefSkill,
          confidence: matchResult.confidence
        });
      } else {
        missing.push({
          skill: prefSkill,
          importance: 'preferred'
        });
      }
    });
    
    // Calculate score
    const requiredMatches = matched.filter(m => 
      requiredSkills.includes(m.skill.toLowerCase())
    ).length;
    const preferredMatches = matched.filter(m => 
      preferredSkills.includes(m.skill.toLowerCase())
    ).length;
    
    const requiredScore = requiredSkills.length > 0 ? requiredMatches / requiredSkills.length : 1;
    const preferredScore = preferredSkills.length > 0 ? preferredMatches / preferredSkills.length : 0;
    
    const score = (requiredScore * 0.8) + (preferredScore * 0.2);
    
    return {
      score,
      matched,
      missing
    };
  }

  /**
   * Find if a skill matches in the resume skills list
   */
  static findSkillMatch(targetSkill, resumeSkills) {
    const target = targetSkill.toLowerCase();
    
    // Exact match
    if (resumeSkills.includes(target)) {
      return { found: true, confidence: 1.0 };
    }
    
    // Partial match
    for (const resumeSkill of resumeSkills) {
      if (resumeSkill.includes(target) || target.includes(resumeSkill)) {
        const similarity = this.calculateStringSimilarity(target, resumeSkill);
        if (similarity > 0.7) {
          return { found: true, confidence: similarity };
        }
      }
    }
    
    // Synonym/related skills matching
    const synonyms = this.getSkillSynonyms(target);
    for (const synonym of synonyms) {
      if (resumeSkills.some(skill => skill.includes(synonym))) {
        return { found: true, confidence: 0.8 };
      }
    }
    
    return { found: false, confidence: 0 };
  }

  /**
   * Get synonyms for common skills
   */
  static getSkillSynonyms(skill) {
    const synonymMap = {
      'javascript': ['js', 'ecmascript', 'node.js', 'nodejs'],
      'typescript': ['ts'],
      'python': ['py'],
      'react': ['reactjs', 'react.js'],
      'angular': ['angularjs'],
      'vue': ['vue.js', 'vuejs'],
      'node.js': ['nodejs', 'node', 'javascript'],
      'mongodb': ['mongo'],
      'postgresql': ['postgres', 'psql'],
      'mysql': ['sql'],
      'aws': ['amazon web services'],
      'gcp': ['google cloud platform', 'google cloud'],
      'azure': ['microsoft azure'],
      'docker': ['containerization'],
      'kubernetes': ['k8s', 'container orchestration']
    };
    
    return synonymMap[skill] || [];
  }

  /**
   * Calculate experience matching score
   */
  static calculateExperienceMatch(resume, job) {
    const resumeYears = resume.experience?.years || 0;
    
    // Map experience levels to years
    const levelRequirements = {
      'entry': { min: 0, max: 2, ideal: 1 },
      'mid': { min: 2, max: 5, ideal: 3 },
      'senior': { min: 5, max: 10, ideal: 7 },
      'lead': { min: 8, max: 15, ideal: 10 },
      'executive': { min: 10, max: 50, ideal: 15 }
    };
    
    const jobLevel = job.experienceLevel || 'mid';
    const requirement = levelRequirements[jobLevel];
    
    if (resumeYears >= requirement.min && resumeYears <= requirement.max) {
      // Perfect range - calculate how close to ideal
      const distanceFromIdeal = Math.abs(resumeYears - requirement.ideal);
      const maxDistance = Math.max(requirement.ideal - requirement.min, requirement.max - requirement.ideal);
      return 1.0 - (distanceFromIdeal / maxDistance) * 0.2;
    } else if (resumeYears > requirement.max) {
      // Overqualified - still good but slightly lower score
      const excess = resumeYears - requirement.max;
      return Math.max(0.7, 0.9 - (excess * 0.05));
    } else {
      // Underqualified - score based on how close they are
      const gap = requirement.min - resumeYears;
      return Math.max(0, 0.8 - (gap * 0.2));
    }
  }

  /**
   * Calculate education matching score
   */
  static calculateEducationMatch(resume, job) {
    if (!resume.education || resume.education.length === 0) {
      return 0.5; // Neutral score if no education info
    }
    
    // Degree level scoring
    const degreeScores = {
      'phd': 1.0,
      'doctorate': 1.0,
      'doctor': 1.0,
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
      
      // Check for degree level matches
      for (const [key, score] of Object.entries(degreeScores)) {
        if (degree.includes(key)) {
          maxScore = Math.max(maxScore, score);
          break;
        }
      }
      
      // Bonus for relevant field of study
      const field = (edu.field || '').toLowerCase();
      const jobTitle = job.title.toLowerCase();
      const jobDesc = job.description.toLowerCase();
      
      if (field && (jobTitle.includes(field) || jobDesc.includes(field))) {
        maxScore = Math.min(1.0, maxScore + 0.1);
      }
    });
    
    return maxScore || 0.5;
  }

  /**
   * Generate evidence snippets for the match
   */
  static generateEvidenceSnippets(resume, job, skillsData) {
    const snippets = [];
    
    // Add skill evidence
    skillsData.matched.forEach(match => {
      if (match.confidence > 0.8) {
        snippets.push({
          type: 'skill',
          text: `Strong match for ${match.skill} (${Math.round(match.confidence * 100)}% confidence)`,
          relevance: match.confidence
        });
      }
    });
    
    // Add experience evidence
    if (resume.experience?.years > 0) {
      snippets.push({
        type: 'experience',
        text: `${resume.experience.years} years of professional experience`,
        relevance: 0.8
      });
    }
    
    // Add education evidence
    if (resume.education && resume.education.length > 0) {
      const highestDegree = resume.education[0];
      snippets.push({
        type: 'education',
        text: `${highestDegree.degree} ${highestDegree.field ? 'in ' + highestDegree.field : ''}`,
        relevance: 0.7
      });
    }
    
    // Sort by relevance and limit
    return snippets
      .sort((a, b) => b.relevance - a.relevance)
      .slice(0, 5);
  }

  /**
   * Generate recommendations for improving the match
   */
  static generateRecommendations(resume, job, skillsData) {
    const recommendations = [];
    
    // Missing required skills
    const missingRequired = skillsData.missing.filter(m => m.importance === 'required');
    if (missingRequired.length > 0) {
      recommendations.push(
        `Consider candidates with ${missingRequired.slice(0, 3).map(m => m.skill).join(', ')} skills`
      );
    }
    
    // Experience level mismatch
    const resumeYears = resume.experience?.years || 0;
    const jobLevel = job.experienceLevel || 'mid';
    
    if (jobLevel === 'senior' && resumeYears < 5) {
      recommendations.push('Candidate may need mentoring for senior-level responsibilities');
    } else if (jobLevel === 'entry' && resumeYears > 5) {
      recommendations.push('Highly experienced candidate - may be overqualified');
    }
    
    // Positive recommendations
    if (skillsData.score > 0.8) {
      recommendations.push('Excellent skill match - strong candidate');
    }
    
    return recommendations.slice(0, 3);
  }

  /**
   * Calculate string similarity using Levenshtein distance
   */
  static calculateStringSimilarity(str1, str2) {
    const longer = str1.length > str2.length ? str1 : str2;
    const shorter = str1.length > str2.length ? str2 : str1;
    
    if (longer.length === 0) return 1.0;
    
    const distance = this.levenshteinDistance(longer, shorter);
    return (longer.length - distance) / longer.length;
  }

  /**
   * Calculate Levenshtein distance between two strings
   */
  static levenshteinDistance(str1, str2) {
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
  }
}

module.exports = MatchingEngine;
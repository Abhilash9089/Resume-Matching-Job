const fs = require('fs').promises;
const path = require('path');
const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');

class FileProcessor {
  
  /**
   * Extract text from uploaded file based on file type
   */
  static async extractText(filePath, fileType) {
    try {
      if (fileType === 'application/pdf') {
        return await this.extractFromPDF(filePath);
      } else if (fileType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
        return await this.extractFromDOCX(filePath);
      } else if (fileType === 'text/plain' || filePath.endsWith('.txt')) {
        // Handle text files for testing
        const fs = require('fs').promises;
        return await fs.readFile(filePath, 'utf8');
      } else {
        throw new Error(`Unsupported file type: ${fileType}`);
      }
    } catch (error) {
      console.error('Text extraction error:', error);
      throw new Error(`Failed to extract text: ${error.message}`);
    }
  }

  /**
   * Extract text from PDF file
   */
  static async extractFromPDF(filePath) {
    try {
      const dataBuffer = await fs.readFile(filePath);
      const data = await pdfParse(dataBuffer);
      return data.text;
    } catch (error) {
      throw new Error(`PDF extraction failed: ${error.message}`);
    }
  }

  /**
   * Extract text from DOCX file
   */
  static async extractFromDOCX(filePath) {
    try {
      const result = await mammoth.extractRawText({ path: filePath });
      return result.value;
    } catch (error) {
      throw new Error(`DOCX extraction failed: ${error.message}`);
    }
  }

  /**
   * Extract skills from resume text using keyword matching
   */
  static extractSkills(text) {
    const skillKeywords = [
      // Programming Languages
      'javascript', 'python', 'java', 'typescript', 'c++', 'c#', 'php', 'ruby', 'go', 'rust',
      'swift', 'kotlin', 'scala', 'r', 'matlab', 'perl', 'shell', 'bash', 'powershell',
      
      // Web Technologies
      'html', 'css', 'react', 'angular', 'vue.js', 'node.js', 'express', 'next.js', 'nuxt.js',
      'svelte', 'jquery', 'bootstrap', 'tailwind', 'sass', 'less', 'webpack', 'vite',
      
      // Backend & Databases
      'sql', 'mongodb', 'postgresql', 'mysql', 'redis', 'elasticsearch', 'graphql', 'rest api',
      'microservices', 'django', 'flask', 'spring', 'laravel', '.net', 'asp.net',
      
      // Cloud & DevOps
      'aws', 'azure', 'gcp', 'docker', 'kubernetes', 'jenkins', 'gitlab', 'github actions',
      'terraform', 'ansible', 'chef', 'puppet', 'nginx', 'apache', 'linux', 'ubuntu',
      
      // Data & AI
      'machine learning', 'deep learning', 'tensorflow', 'pytorch', 'pandas', 'numpy',
      'scikit-learn', 'data science', 'data analysis', 'big data', 'hadoop', 'spark',
      
      // Mobile
      'ios', 'android', 'react native', 'flutter', 'xamarin', 'cordova', 'ionic',
      
      // Tools & Methodologies
      'git', 'svn', 'jira', 'confluence', 'slack', 'agile', 'scrum', 'kanban', 'devops',
      'ci/cd', 'tdd', 'bdd', 'unit testing', 'integration testing', 'selenium', 'jest',
      
      // Soft Skills
      'leadership', 'team management', 'project management', 'communication', 'problem solving',
      'analytical thinking', 'creativity', 'adaptability', 'time management'
    ];

    const extractedSkills = [];
    const lowerText = text.toLowerCase();

    skillKeywords.forEach(skill => {
      // Use word boundaries to avoid partial matches
      const regex = new RegExp(`\\b${skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi');
      if (regex.test(lowerText)) {
        // Capitalize first letter of each word
        const formattedSkill = skill.split(' ')
          .map(word => word.charAt(0).toUpperCase() + word.slice(1))
          .join(' ');
        extractedSkills.push(formattedSkill);
      }
    });

    return [...new Set(extractedSkills)]; // Remove duplicates
  }

  /**
   * Extract experience information from resume text
   */
  static extractExperience(text) {
    const experience = {
      years: 0,
      companies: [],
      description: ''
    };

    // Extract years of experience using various patterns
    const yearPatterns = [
      /(\d+)\+?\s*years?\s*(?:of\s*)?experience/gi,
      /experience\s*:?\s*(\d+)\+?\s*years?/gi,
      /(\d+)\+?\s*years?\s*in/gi,
      /over\s*(\d+)\s*years?/gi
    ];

    let maxYears = 0;
    yearPatterns.forEach(pattern => {
      const matches = text.matchAll(pattern);
      for (const match of matches) {
        const years = parseInt(match[1]);
        if (years > maxYears && years <= 50) { // Reasonable upper limit
          maxYears = years;
        }
      }
    });

    experience.years = maxYears;

    // Extract company names (basic pattern matching)
    const companyPatterns = [
      /(?:worked\s+at|employed\s+at|position\s+at|job\s+at)\s+([A-Z][a-zA-Z\s&.,]+?)(?:\s+as|\s+from|\s+\(|\.|\n)/gi,
      /([A-Z][a-zA-Z\s&.,]+?)\s+(?:-|–)\s*(?:Software|Developer|Engineer|Manager|Analyst|Consultant)/gi
    ];

    const companies = new Set();
    companyPatterns.forEach(pattern => {
      const matches = text.matchAll(pattern);
      for (const match of matches) {
        const company = match[1].trim();
        if (company.length > 2 && company.length < 50) {
          companies.add(company);
        }
      }
    });

    experience.companies = Array.from(companies).slice(0, 10); // Limit to 10 companies
    experience.description = this.extractExperienceDescription(text);

    return experience;
  }

  /**
   * Extract education information from resume text
   */
  static extractEducation(text) {
    const education = [];
    
    // Common degree patterns
    const degreePatterns = [
      /(?:Bachelor|B\.?A\.?|B\.?S\.?|B\.?Sc\.?|B\.?Tech\.?|B\.?E\.?)\s*(?:of|in|degree)?\s*([A-Za-z\s]+?)(?:\s+from|\s+at|\s+-|\n|\.)/gi,
      /(?:Master|M\.?A\.?|M\.?S\.?|M\.?Sc\.?|M\.?Tech\.?|MBA|M\.?B\.?A\.?)\s*(?:of|in|degree)?\s*([A-Za-z\s]+?)(?:\s+from|\s+at|\s+-|\n|\.)/gi,
      /(?:PhD|Ph\.?D\.?|Doctorate|Doctor)\s*(?:of|in)?\s*([A-Za-z\s]+?)(?:\s+from|\s+at|\s+-|\n|\.)/gi
    ];

    degreePatterns.forEach(pattern => {
      const matches = text.matchAll(pattern);
      for (const match of matches) {
        const degree = match[0].trim();
        const field = match[1] ? match[1].trim() : '';
        
        // Extract year if present
        const yearMatch = text.match(new RegExp(`${degree.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}.*?(19|20)\\d{2}`, 'i'));
        const year = yearMatch ? parseInt(yearMatch[1] + yearMatch[1].slice(-2)) : null;
        
        // Extract institution
        const institutionMatch = text.match(new RegExp(`${degree.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}.*?(?:from|at)\\s+([A-Za-z\\s,]+?)(?:\\n|\\.|,|$)`, 'i'));
        const institution = institutionMatch ? institutionMatch[1].trim() : '';

        education.push({
          degree: degree,
          field: field,
          institution: institution,
          year: year
        });
      }
    });

    return education.slice(0, 5); // Limit to 5 education entries
  }

  /**
   * Extract a brief experience description
   */
  static extractExperienceDescription(text) {
    // Look for experience or work history sections
    const sections = text.split(/(?:experience|work\s+history|employment|professional\s+experience)/i);
    
    if (sections.length > 1) {
      // Take the section after "experience" keyword and limit to reasonable length
      const experienceSection = sections[1].substring(0, 500);
      return experienceSection.trim();
    }
    
    return '';
  }

  /**
   * Extract contact information from resume text
   */
  static extractContactInfo(text) {
    const contact = {};

    // Extract email
    const emailMatch = text.match(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/);
    if (emailMatch) {
      contact.email = emailMatch[0];
    }

    // Extract phone number
    const phonePatterns = [
      /(?:\+?1[-.\s]?)?\(?([0-9]{3})\)?[-.\s]?([0-9]{3})[-.\s]?([0-9]{4})/,
      /(?:\+?1[-.\s]?)?([0-9]{3})[-.\s]?([0-9]{3})[-.\s]?([0-9]{4})/,
      /\+?[1-9]\d{1,14}/
    ];

    for (const pattern of phonePatterns) {
      const phoneMatch = text.match(pattern);
      if (phoneMatch) {
        contact.phone = phoneMatch[0];
        break;
      }
    }

    return contact;
  }

  /**
   * Clean up extracted text
   */
  static cleanText(text) {
    return text
      .replace(/\s+/g, ' ') // Replace multiple spaces with single space
      .replace(/\n+/g, '\n') // Replace multiple newlines with single newline
      .trim();
  }
}

module.exports = FileProcessor;
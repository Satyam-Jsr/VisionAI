// Resume parsing for extracting text and structured data from PDFs and text files
const fs = require('fs')
const path = require('path')
const pdfParse = require('pdf-parse')

async function parseResumeFile(filePath) {
  try {
    const ext = path.extname(filePath).toLowerCase()
    
    if (ext === '.pdf') {
      const dataBuffer = fs.readFileSync(filePath)
      const data = await pdfParse(dataBuffer)
      return data.text
    }
    
    if (ext === '.txt') {
      return fs.readFileSync(filePath, 'utf-8')
    }
    
    if (ext === '.docx') {
      // Placeholder: docx parsing requires additional library
      console.warn('DOCX parsing not yet supported - treating as text')
      return fs.readFileSync(filePath, 'utf-8')
    }
    
    return fs.readFileSync(filePath, 'utf-8')
  } catch (err) {
    console.error('Resume file parse error:', err)
    return null
  }
}

async function extractResumeContext(resumeText) {
  // Extract structured data from resume for targeted questioning
  
  if (!resumeText) return null
  
  const context = {
    rawText: resumeText.substring(0, 2000), // First 2000 chars for context window
    projects: extractProjects(resumeText),
    technologies: extractTechnologies(resumeText),
    skills: extractSkills(resumeText),
    companies: extractCompanies(resumeText),
    languages: extractLanguages(resumeText),
    certifications: extractCertifications(resumeText),
    summary: generateSummary(resumeText)
  }
  
  return context
}

function extractProjects(text) {
  // Extract project descriptions with keywords
  const lines = text.split('\n')
  const projectKeywords = ['project', 'built', 'developed', 'created', 'designed', 'led', 'architected']
  const projects = []
  
  lines.forEach((line, idx) => {
    if (projectKeywords.some(kw => line.toLowerCase().includes(kw)) && line.trim().length > 10) {
      // Include this line and next line for context
      const project = line.trim()
      if (project && !projects.includes(project)) {
        projects.push(project.substring(0, 150)) // Truncate to 150 chars
      }
    }
  })
  
  return projects.slice(0, 5)
}

function extractTechnologies(text) {
  // Extract specific technology mentions with confidence
  const techDatabase = {
    'React': ['react', 'react.js', 'reactjs'],
    'Node.js': ['node.js', 'nodejs', 'node'],
    'Python': ['python'],
    'Java': ['java', 'spring boot', 'spring'],
    'TypeScript': ['typescript', 'ts'],
    'PostgreSQL': ['postgresql', 'postgres', 'pg'],
    'MongoDB': ['mongodb', 'mongo'],
    'Redis': ['redis'],
    'AWS': ['aws', 'amazon web services', 's3', 'ec2', 'lambda'],
    'Docker': ['docker', 'containerization'],
    'Kubernetes': ['kubernetes', 'k8s'],
    'GraphQL': ['graphql'],
    'Vue': ['vue', 'vue.js', 'vuejs'],
    'Angular': ['angular', 'angular.js'],
    'Express': ['express', 'expressjs'],
    'Django': ['django'],
    'SQL': ['sql', 'mysql', 'sqlite'],
    'Git': ['git', 'github', 'gitlab', 'bitbucket'],
    'CI/CD': ['ci/cd', 'jenkins', 'gitlab ci', 'github actions'],
    'REST API': ['rest api', 'restful'],
    'Microservices': ['microservices', 'microservice'],
    'Testing': ['jest', 'mocha', 'pytest', 'unit test', 'integration test']
  }
  
  const textLower = text.toLowerCase()
  const found = {}
  
  Object.entries(techDatabase).forEach(([tech, keywords]) => {
    keywords.forEach(kw => {
      if (textLower.includes(kw)) {
        found[tech] = true
      }
    })
  })
  
  return Object.keys(found)
}

function extractSkills(text) {
  // Extract skill sections and highlighted skills
  const skillSections = ['skills', 'technical skills', 'competencies', 'core competencies', 'expertise']
  const lines = text.split('\n')
  const skills = []
  
  let inSkillsSection = false
  lines.forEach(line => {
    const lineLC = line.toLowerCase()
    
    // Check if we're entering a skills section
    if (skillSections.some(sec => lineLC.includes(sec))) {
      inSkillsSection = true
      return
    }
    
    // Check if we're leaving the skills section
    if (inSkillsSection && (lineLC.includes('experience') || lineLC.includes('education'))) {
      inSkillsSection = false
      return
    }
    
    // Extract skills from this section
    if (inSkillsSection && line.trim().length > 0 && !line.includes('•')) {
      const skill = line.trim().substring(0, 50)
      if (skill && skills.length < 10) {
        skills.push(skill)
      }
    }
  })
  
  return skills
}

function extractCompanies(text) {
  // Extract company/employer names
  const lines = text.split('\n')
  const companies = []
  
  lines.forEach(line => {
    // Look for company names (usually in caps or followed by employment dates)
    const trimmed = line.trim()
    if ((trimmed.toUpperCase() === trimmed || trimmed.includes('Inc') || trimmed.includes('LLC') || trimmed.includes('Corp')) 
        && trimmed.length > 2 && trimmed.length < 100) {
      companies.push(trimmed)
    }
  })
  
  return [...new Set(companies)].slice(0, 5) // Remove duplicates, limit to 5
}

function extractLanguages(text) {
  // Extract programming languages mentioned
  const languages = {
    'Python': false,
    'JavaScript': false,
    'Java': false,
    'C++': false,
    'Go': false,
    'Rust': false,
    'Ruby': false,
    'PHP': false,
    'C#': false,
    'Kotlin': false
  }
  
  const textLower = text.toLowerCase()
  Object.keys(languages).forEach(lang => {
    if (textLower.includes(lang.toLowerCase())) {
      languages[lang] = true
    }
  })
  
  return Object.entries(languages)
    .filter(([_, found]) => found)
    .map(([lang, _]) => lang)
}

function extractCertifications(text) {
  // Extract certifications and licenses
  const certKeywords = ['certified', 'certification', 'aws certified', 'gcp', 'azure', 'diploma', 'degree']
  const lines = text.split('\n')
  const certs = []
  
  lines.forEach(line => {
    if (certKeywords.some(kw => line.toLowerCase().includes(kw))) {
      const cert = line.trim()
      if (cert && cert.length > 5) {
        certs.push(cert.substring(0, 80))
      }
    }
  })
  
  return certs.slice(0, 5)
}

function generateSummary(text) {
  // Create a brief summary of the resume for context
  const lines = text.split('\n').filter(l => l.trim().length > 0)
  
  // Try to find a summary section
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].toLowerCase()
    if (line.includes('summary') || line.includes('about') || line.includes('objective')) {
      const summaryText = lines.slice(i + 1, i + 4).join(' ').trim()
      return summaryText.substring(0, 200)
    }
  }
  
  // Fallback: use first few meaningful lines
  return lines.slice(0, 3).join(' ').substring(0, 200)
}

module.exports = { parseResumeFile, extractResumeContext, extractTechnologies, extractProjects }


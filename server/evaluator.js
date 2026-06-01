// Feedback and evaluation engine for interview performance analysis
const { generateQuestion, detectWeakness } = require('./llm')

class EvaluationEngine {
  // Score communication based on answer characteristics
  scoreCommunication(answers) {
    if (!answers || answers.length === 0) return 0
    
    let totalScore = 0
    let scoreCount = 0
    
    answers.forEach(({ answer }) => {
      if (!answer) return
      
      const text = answer.toLowerCase().trim()
      const words = text.split(/\s+/).length
      
      // Scoring factors:
      // - Conciseness: Not too long, not too short (10-100 words is ideal)
      // - Clarity: Uses specific terms, avoids "ummm", "like", "you know"
      // - Structure: Mentions context, action, result
      
      let score = 50 // Base score
      
      // Penalize rambling (>200 words = hard to follow)
      if (words > 200) score -= 20
      // Reward concise answers (20-100 words)
      else if (words >= 20 && words <= 100) score += 10
      // Penalize too short (<10 words)
      else if (words < 10) score -= 15
      
      // Penalize filler words
      const fillers = (text.match(/\b(um|uh|umm|like|you know|i think|i guess|basically|kinda|sorta)\b/g) || []).length
      score -= fillers * 3
      
      // Reward specific technical terms
      const techTerms = (text.match(/\b(api|database|cache|sql|query|algorithm|complexity|optimization|deployment|architecture|service|module|function|class|object)\b/g) || []).length
      score += Math.min(techTerms * 2, 20)
      
      // Reward action-oriented language (did, built, designed, implemented)
      const actionWords = (text.match(/\b(built|implemented|designed|created|architected|developed|fixed|optimized|refactored|deployed)\b/g) || []).length
      score += Math.min(actionWords * 3, 15)
      
      totalScore += Math.max(0, Math.min(100, score))
      scoreCount++
    })
    
    return Math.round(totalScore / scoreCount)
  }

  // Score confidence based on hesitation and certainty indicators
  scoreConfidence(answers) {
    if (!answers || answers.length === 0) return 0
    
    let totalScore = 0
    let scoreCount = 0
    
    answers.forEach(({ answer }) => {
      if (!answer) return
      
      const text = answer.toLowerCase().trim()
      let score = 70 // Base score (assume moderate confidence)
      
      // Penalize uncertainty markers
      const uncertaintyMarkers = (text.match(/\b(not sure|i think|maybe|might|probably|i guess|i'm not|unsure)\b/g) || []).length
      score -= uncertaintyMarkers * 5
      
      // Reward certainty markers
      const certaintyMarkers = (text.match(/\b(definitely|certainly|clearly|absolutely|obviously|completely|proven|confirmed)\b/g) || []).length
      score += certaintyMarkers * 4
      
      // Penalize incomplete thoughts (ellipsis, trailing off)
      if (text.endsWith('...') || text.endsWith('so...')) score -= 10
      
      // Reward questions asked (shows engagement and critical thinking)
      if (text.includes('?')) score += 5
      
      // Long answer with no hesitation = more confident
      const words = text.split(/\s+/).length
      if (words > 50 && uncertaintyMarkers === 0) score += 10
      
      totalScore += Math.max(0, Math.min(100, score))
      scoreCount++
    })
    
    return Math.round(totalScore / scoreCount)
  }

  // Score technical depth: specificity, correctness indicators, architecture understanding
  scoreTechnicalDepth(answers, topics, weak_topics) {
    if (!answers || answers.length === 0) return 0
    
    let totalScore = 0
    let scoreCount = 0
    
    answers.forEach(({ answer }) => {
      if (!answer) return
      
      const text = answer.toLowerCase().trim()
      let score = 50 // Base score
      
      // Reward specific examples (mentions specific tech, frameworks, patterns)
      const specificTechs = (text.match(/\b(react|vue|angular|express|django|spring|postgres|mongodb|redis|docker|kubernetes|aws|azure|gcp)\b/g) || []).length
      score += Math.min(specificTechs * 3, 20)
      
      // Reward architecture/design knowledge
      const archKeywords = (text.match(/\b(microservices|monolith|scalable|distributed|eventual consistency|caching|load balancing|sharding|replication|cdc|saga pattern|circuit breaker)\b/g) || []).length
      score += Math.min(archKeywords * 5, 25)
      
      // Reward problem-solving approach
      const problemSolving = (text.match(/\b(problem|challenge|bottleneck|trade-off|tradeoff|consider|evaluate|approach|solution|strategy)\b/g) || []).length
      score += Math.min(problemSolving * 2, 15)
      
      // Penalize vague answers (generic, no specifics)
      if (text.length < 30) score -= 20
      
      // Penalize dead giveaway weak answers
      const vaguePhrases = (text.match(/\b(i don't know|not sure|something like|pretty much|and stuff|whatever|i guess|basically that's it)\b/g) || []).length
      score -= vaguePhrases * 8
      
      totalScore += Math.max(0, Math.min(100, score))
      scoreCount++
    })
    
    return Math.round(totalScore / scoreCount)
  }

  // Detect weak areas from full interview
  detectWeakAreas(answers, weak_topics) {
    const weakAreas = [...(weak_topics || [])]
    
    // Analyze all answers for patterns
    const textAllAnswers = answers.map(a => a.answer).join(' ').toLowerCase()
    
    // Check for common weak signals
    const weakSignals = {
      'Concurrency': /\b(thread|mutex|lock|concurrent|race condition|deadlock)\b/i,
      'Database Design': /\b(normalization|index|query optimization|schema|transaction)\b/i,
      'System Scaling': /\b(scale|load|throughput|latency|bottleneck|shard)\b/i,
      'API Design': /\b(rest|graphql|grpc|versioning|deprecation|rate limiting)\b/i,
      'Error Handling': /\b(exception|error handling|retry|timeout|circuit breaker)\b/i,
      'Testing': /\b(unit test|integration test|mock|fixture|coverage)\b/i,
      'DevOps/Deployment': /\b(ci\/cd|docker|kubernetes|infrastructure|deployment|monitoring)\b/i,
      'Security': /\b(authentication|authorization|encryption|sql injection|xss|csp)\b/i,
    }
    
    // Look for areas NOT mentioned (gaps indicate weakness)
    Object.entries(weakSignals).forEach(([area, regex]) => {
      if (!regex.test(textAllAnswers)) {
        weakAreas.push(area)
      }
    })
    
    // Remove duplicates and limit to top 5
    return [...new Set(weakAreas)].slice(0, 5)
  }

  // Generate improvement recommendations
  generateRecommendations(scores, weakAreas) {
    const recommendations = []
    
    // Communication recommendations
    if (scores.communication < 60) {
      recommendations.push({
        category: 'Communication',
        severity: 'high',
        suggestion: 'Practice being more concise. Aim for 30-60 second answers. Remove filler words (um, like, you know).'
      })
    } else if (scores.communication < 75) {
      recommendations.push({
        category: 'Communication',
        severity: 'medium',
        suggestion: 'Use more specific technical terms. Structure answers with context → action → result.'
      })
    }
    
    // Confidence recommendations
    if (scores.confidence < 50) {
      recommendations.push({
        category: 'Confidence',
        severity: 'high',
        suggestion: 'Practice explaining concepts you\'re unsure about. Work on SOLID fundamentals before advanced topics.'
      })
    } else if (scores.confidence < 70) {
      recommendations.push({
        category: 'Confidence',
        severity: 'medium',
        suggestion: 'Own your knowledge. Avoid hedging with "I think" or "maybe". If unsure, say "I haven\'t worked with that, but here\'s my approach."'
      })
    }
    
    // Technical depth recommendations
    if (scores.technicalDepth < 60) {
      recommendations.push({
        category: 'Technical Depth',
        severity: 'high',
        suggestion: 'Study system design fundamentals: caching, databases, scalability, trade-offs. Build more projects.'
      })
    } else if (scores.technicalDepth < 75) {
      recommendations.push({
        category: 'Technical Depth',
        severity: 'medium',
        suggestion: 'Go deeper on weaknesses: ' + weakAreas.slice(0, 2).join(', ') + '. Study real-world case studies.'
      })
    }
    
    // Specific weak area recommendations
    weakAreas.slice(0, 3).forEach(area => {
      recommendations.push({
        category: 'Knowledge Gap',
        severity: 'medium',
        suggestion: `Study ${area} in detail. Read design patterns, build a project using these concepts.`
      })
    })
    
    return recommendations
  }

  // Generate full feedback report
  async generateFeedbackReport(sessionData) {
    const { answers, type, weak_topics, resume_context, personality, interrupt_count, pressure_score } = sessionData
    
    const scores = {
      communication: this.scoreCommunication(answers),
      confidence: this.scoreConfidence(answers),
      technicalDepth: this.scoreTechnicalDepth(answers, [], weak_topics)
    }
    
    // Apply pressure factor if interrupts occurred
    let overallScore = Math.round(
      scores.communication * 0.25 +
      scores.confidence * 0.25 +
      scores.technicalDepth * 0.50
    )
    
    // Adjust score if there were many interrupts (sign of communication issues)
    if (interrupt_count && interrupt_count > 2) {
      overallScore = Math.round(overallScore * 0.95)
    }
    
    const weakAreas = this.detectWeakAreas(answers, weak_topics)
    const recommendations = this.generateRecommendations(scores, weakAreas)
    
    // Determine performance tier
    let performanceTier = 'Needs Improvement'
    if (overallScore >= 80) performanceTier = 'Strong'
    else if (overallScore >= 70) performanceTier = 'Good'
    else if (overallScore >= 60) performanceTier = 'Fair'
    
    const report = {
      overallScore,
      performanceTier,
      scores,
      weakAreas,
      strengths: this.identifyStrengths(answers),
      recommendations,
      interviewType: type,
      personality: personality || 'challenging',
      totalAnswers: answers.length,
      interruptCount: interrupt_count || 0,
      pressureScore: pressure_score || 0,
      feedback: {
        vagueness: interrupt_count && interrupt_count > 0 ? 'You were interrupted for vague answers. Be more specific and concrete.' : 'Good clarity in your answers.',
        pressureHandling: pressure_score && pressure_score > 20 ? 'You experienced pressure during this interview. Practice staying calm under difficult questions.' : 'You handled the pressure well.'
      },
      timestamp: new Date().toISOString()
    }
    
    return report
  }

  // Identify areas of strength
  identifyStrengths(answers) {
    const strengths = []
    const textAllAnswers = answers.map(a => a.answer).join(' ').toLowerCase()
    
    const strengthPatterns = {
      'System Design Thinking': /\b(scalable|load|distributed|cache|sharding|replication)\b/i,
      'Problem-Solving Approach': /\b(trade-off|approach|consider|evaluate|pros|cons)\b/i,
      'Code Quality Focus': /\b(testing|optimization|refactoring|maintainability|readability)\b/i,
      'Communication': /\b(explained|clearly|walked through|step by step)\b/i,
      'Technical Breadth': /\b(full stack|frontend|backend|devops|database)\b/i,
    }
    
    Object.entries(strengthPatterns).forEach(([strength, regex]) => {
      if (regex.test(textAllAnswers)) {
        strengths.push(strength)
      }
    })
    
    return strengths.slice(0, 3)
  }
}

module.exports = new EvaluationEngine()

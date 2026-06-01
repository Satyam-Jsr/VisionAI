// Interviewer personality system with interruption and pressure mechanics
const PERSONALITIES = {
  strict: {
    name: 'Strict Interviewer',
    description: 'Demanding, challenges weak answers immediately',
    interruptVagueness: 0.8,
    followUpIntensity: 'aggressive',
    pressureFactor: 1.3,
    timeMultiplier: 0.7,
    systemPromptAddition: 'You are a highly demanding technical interviewer. Do not accept vague answers. Challenge the candidate when they lack specifics. Be direct and critical but professional.'
  },
  friendly: {
    name: 'Friendly Interviewer',
    description: 'Collaborative, guides candidate through difficult questions',
    interruptVagueness: 0.3,
    followUpIntensity: 'gentle',
    pressureFactor: 0.7,
    timeMultiplier: 1.3,
    systemPromptAddition: 'You are a supportive technical interviewer. Help the candidate succeed. Offer gentle hints when they struggle. Be encouraging but still thorough.'
  },
  challenging: {
    name: 'Challenging Interviewer',
    description: 'Pushes boundaries, probes deeper on every answer',
    interruptVagueness: 0.7,
    followUpIntensity: 'intense',
    pressureFactor: 1.1,
    timeMultiplier: 0.85,
    systemPromptAddition: 'You are a rigorous technical interviewer. Always probe deeper. Ask follow-up questions that test the limits of the candidate\'s knowledge. Be fair but relentless.'
  },
  socratic: {
    name: 'Socratic Interviewer',
    description: 'Asks questions that make candidates think deeper',
    interruptVagueness: 0.6,
    followUpIntensity: 'thoughtful',
    pressureFactor: 0.9,
    timeMultiplier: 1.0,
    systemPromptAddition: 'You are a Socratic interviewer. Instead of directly challenging, ask questions that guide the candidate to discover gaps in their knowledge. Be philosophical and thoughtful.'
  },
  pragmatic: {
    name: 'Pragmatic Interviewer',
    description: 'Focuses on real-world experience and practical skills',
    interruptVagueness: 0.75,
    followUpIntensity: 'direct',
    pressureFactor: 1.0,
    timeMultiplier: 0.9,
    systemPromptAddition: 'You are a pragmatic technical interviewer. Focus on real-world experience. Ask about actual projects and decisions. Don\'t waste time on theory unless it\'s practically relevant.'
  }
}

class InterviewerPersonality {
  constructor(personalityType = 'challenging') {
    this.personality = PERSONALITIES[personalityType] || PERSONALITIES.challenging
    this.type = personalityType
  }

  /**
   * Determine if interviewer should interrupt based on answer quality
   */
  shouldInterrupt(answer, question) {
    if (!answer || answer.length < 10) {
      return Math.random() < this.personality.interruptVagueness + 0.2
    }

    const vagueIndicators = [
      /\b(i think|probably|maybe|sort of|kind of|like|uh|um|you know)\b/gi,
      /\b(etc|and stuff|something like that|and things)\b/gi,
      /\b(i don't know|not sure|can't remember)\b/gi
    ]

    let vagueScore = 0
    vagueIndicators.forEach(pattern => {
      const matches = answer.match(pattern) || []
      vagueScore += matches.length * 0.1
    })

    // Penalize very short answers
    if (answer.split(' ').length < 15) {
      vagueScore += 0.3
    }

    const interruptThreshold = 1 - this.personality.interruptVagueness
    return vagueScore > interruptThreshold
  }

  /**
   * Generate interruption message based on personality
   */
  generateInterruption(answer, question) {
    const interruptions = {
      strict: [
        'That\'s too vague. Be more specific.',
        'I need details. What exactly did you do?',
        'That doesn\'t answer my question. Try again.',
        'Your answer lacks specifics. Elaborate.'
      ],
      friendly: [
        'Could you give me a bit more detail on that?',
        'I think there\'s more to unpack here. Walk me through it.',
        'Help me understand better - what exactly happened?',
        'That\'s a start, but can you dive deeper?'
      ],
      challenging: [
        'That\'s interesting, but what about edge cases?',
        'I\'m not convinced. What if X happened instead?',
        'That only covers half the problem. What about Y?',
        'You\'re missing the complexity here. Elaborate.'
      ],
      socratic: [
        'Why do you think that\'s the right approach?',
        'What assumptions are you making there?',
        'Have you considered alternative solutions?',
        'What would happen if that assumption was wrong?'
      ],
      pragmatic: [
        'Did you actually implement this in production?',
        'How did this work out in real projects?',
        'What lessons did you learn from this?',
        'Did it scale? What were the actual constraints?'
      ]
    }

    const personalityInterruptions = interruptions[this.type] || interruptions.challenging
    return personalityInterruptions[Math.floor(Math.random() * personalityInterruptions.length)]
  }

  /**
   * Calculate time limit based on personality and round
   */
  getTimeLimit(round) {
    const baseTimes = {
      intro: 90,
      resume: 120,
      technical: 180,
      behavioral: 150,
      closing: 60
    }

    const baseTime = baseTimes[round] || 120
    return Math.round(baseTime * this.personality.timeMultiplier)
  }

  /**
   * Get system prompt addition for LLM
   */
  getSystemPromptAddition() {
    return this.personality.systemPromptAddition
  }

  /**
   * Get personality name
   */
  getName() {
    return this.personality.name
  }

  /**
   * Get follow-up intensity for state machine
   */
  getFollowUpIntensity() {
    return this.personality.followUpIntensity
  }

  /**
   * Get pressure factor (affects scoring, question difficulty)
   */
  getPressureFactor() {
    return this.personality.pressureFactor
  }
}

module.exports = { InterviewerPersonality, PERSONALITIES }

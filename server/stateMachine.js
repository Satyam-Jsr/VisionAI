const { v4: uuidv4 } = require('uuid')
const { generateQuestion, detectWeakness } = require('./llm')
const { InterviewerPersonality } = require('./interviewer')

class InterviewStateMachine {
  constructor(){
    this.sessions = new Map()
  }

  createSession({type, resumeText, resumeContext, personality = 'challenging'}){
    const id = uuidv4()
    const interviewer = new InterviewerPersonality(personality)
    const session = {
      id,
      type,
      resumeText: resumeText || null,
      resumeContext: resumeContext || null,
      personality: personality,
      interviewer: interviewer,
      round: 'intro',
      difficulty: 'medium',
      weak_topics: [],
      follow_up_depth: 0,
      time_elapsed: 0,
      time_limit: interviewer.getTimeLimit('intro'),
      answers: [],
      current_question: null,
      question_count: 0,
      follow_up_count: 0,
      interrupt_count: 0,
      topics_asked: [],
      probed_projects: [],
      pressure_score: 0
    }
    this.sessions.set(id, session)
    return session
  }

  getSession(id){
    return this.sessions.get(id)
  }

  async nextQuestion(id, answer){
    const s = this.sessions.get(id)
    if(!s) return null

    // Store answer
    s.answers.push({ round: s.round, question: s.current_question, answer })
    s.question_count++

    // Check for interruption (Advanced Realism)
    if (s.interviewer && s.interviewer.shouldInterrupt(answer, s.current_question)) {
      s.interrupt_count++
      s.pressure_score += 5
      const interruption = s.interviewer.generateInterruption(answer, s.current_question)
      return interruption + ' (Answer this more thoroughly.)'
    }

    // Detect weakness in answer
    if (s.current_question) {
      const weakness = await detectWeakness(answer, s.current_question)
      if (weakness && !s.weak_topics.includes(weakness)) {
        s.weak_topics.push(weakness)
      }
    }

    // Decide: follow-up or move to next round
    const shouldFollowUp = s.follow_up_depth < 1 && Math.random() > 0.4
    
    if (shouldFollowUp && s.follow_up_count < 2) {
      s.follow_up_depth++
      s.follow_up_count++
      // Generate follow-up question
      const nextQ = await generateQuestion({
        type: s.type,
        resume: s.resumeContext,
        round: s.round,
        previousAnswer: answer,
        weak_topics: s.weak_topics
      })
      s.current_question = nextQ
      return nextQ || 'Can you elaborate on that?'
    }

    // Move to next round
    s.follow_up_depth = 0
    s.follow_up_count = 0
    
    const roundSequence = ['intro', 'resume', 'technical', 'behavioral', 'closing']
    const currentIndex = roundSequence.indexOf(s.round)
    const nextIndex = currentIndex + 1

    if (nextIndex >= roundSequence.length) {
      s.round = 'closing'
      s.time_limit = s.interviewer.getTimeLimit('closing')
      const nextQ = await generateQuestion({
        type: s.type,
        resume: s.resumeContext,
        round: 'closing',
        previousAnswer: answer,
        weak_topics: s.weak_topics
      })
      s.current_question = nextQ
      return nextQ || 'Thank you for your time. Any questions for us?'
    }

    s.round = roundSequence[nextIndex]
    s.time_limit = s.interviewer.getTimeLimit(s.round)
    const nextQ = await generateQuestion({
      type: s.type,
      resume: s.resumeContext,
      round: s.round,
      previousAnswer: answer,
      weak_topics: s.weak_topics
    })
    s.current_question = nextQ
    return nextQ || 'Let\'s continue to the next topic.'
  }
}

module.exports = new InterviewStateMachine()


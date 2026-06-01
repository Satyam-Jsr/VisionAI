const express = require('express')
const multer = require('multer')
const upload = multer({ dest: './uploads/' })
const router = express.Router()
const state = require('../stateMachine')
const { generateQuestion } = require('../llm')
const { parseResumeFile, extractResumeContext } = require('../resumeParser')
const voiceProcessor = require('../voiceProcessor')

router.post('/start', upload.single('resume'), async (req, res) => {
  const type = req.body.type || 'technical'
  const personality = req.body.personality || 'challenging'
  
  let resumeContext = null
  let resumeText = null
  
  // Parse uploaded resume if provided
  if (req.file) {
    try {
      resumeText = await parseResumeFile(req.file.path)
      if (resumeText) {
        resumeContext = await extractResumeContext(resumeText)
      }
    } catch (err) {
      console.error('Resume parsing error:', err)
      // Continue without resume context
    }
  }
  
  const session = state.createSession({
    type,
    resumeText,
    resumeContext,
    personality
  })
  
  try {
    // Generate initial greeting/question with resume context if available
    const contextForPrompt = resumeContext ? {
      projects: resumeContext.projects,
      technologies: resumeContext.technologies,
      companies: resumeContext.companies
    } : null
    
    const question = await generateQuestion({
      type,
      resume: contextForPrompt,
      round: 'intro',
      previousAnswer: null,
      weak_topics: []
    })
    
    session.current_question = question
    res.json({
      id: session.id,
      question: question || 'Hello, let\'s begin the interview. Tell me about yourself.',
      resumeAnalyzed: !!resumeContext,
      personality: session.personality,
      interviewerName: session.interviewer.getName(),
      timeLimit: session.time_limit
    })
  } catch (err) {
    console.error('Failed to start interview:', err)
    res.status(500).json({error: 'Failed to start interview'})
  }
})

router.post('/answer', express.json(), async (req, res) => {
  const { id, answer } = req.body
  
  if (!id || !answer) {
    return res.status(400).json({error: 'Missing id or answer'})
  }
  
  try {
    const nextQ = await state.nextQuestion(id, answer)
    res.json({nextQuestion: nextQ})
  } catch (err) {
    console.error('Answer processing failed:', err)
    res.status(500).json({error: 'Failed to process answer'})
  }
})

// Accept any audio/raw body for transcription (handle webm/ogg/webm or wav from browser)
router.post('/transcribe', express.raw({type: '*/*', limit: '50mb'}), async (req, res) => {
  try {
    if (!req.body || req.body.length === 0) {
      return res.status(400).json({error: 'No audio data'})
    }
    
    const text = await voiceProcessor.speechToTextBuffer(req.body)
    res.json({text})
  } catch (err) {
    console.error('Transcription failed:', err)
    res.status(500).json({error: 'Transcription failed: ' + err.message})
  }
})

router.post('/synthesize', express.json(), async (req, res) => {
  const { text } = req.body
  
  if (!text) {
    return res.status(400).json({error: 'No text provided'})
  }
  
  try {
    const audioBuffer = await voiceProcessor.textToSpeechBuffer(text)
    res.type('audio/wav')
    res.send(audioBuffer)
  } catch (err) {
    console.error('Synthesis failed:', err)
    res.status(500).json({error: 'Synthesis failed: ' + err.message})
  }
})

router.post('/feedback', express.json(), async (req, res) => {
  const { id } = req.body
  
  try {
    const session = state.getSession(id)
    if (!session) {
      return res.status(404).json({error: 'Session not found'})
    }
    
    const evaluator = require('../evaluator')
    const report = await evaluator.generateFeedbackReport({
      answers: session.answers,
      type: session.type,
      weak_topics: session.weak_topics,
      resume_context: session.resumeContext,
      personality: session.personality,
      interrupt_count: session.interrupt_count,
      pressure_score: session.pressure_score
    })
    
    res.json(report)
  } catch (err) {
    console.error('Feedback generation failed:', err)
    res.status(500).json({error: 'Failed to generate feedback'})
  }
})

module.exports = router




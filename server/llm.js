// OpenRouter LLM integration for interview generation
const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY
const OPENROUTER_BASE_URL = 'https://openrouter.ai/api/v1'

async function generateQuestion(context) {
  const { type, resume, round, previousAnswer, weak_topics } = context

  const systemPrompt = `You are a professional technical interviewer conducting a ${type} interview. 
Your goal is to assess the candidate's skills in a realistic, challenging way.
Be concise, professional, and slightly skeptical. Avoid being overly friendly or encouraging.
Ask one clear question at a time. Don't explain or teach. Challenge vague answers with follow-ups.
Keep responses under 100 tokens.`

  let userPrompt = ''
  
  if (round === 'intro') {
    userPrompt = 'Start the interview with a brief greeting and ask them to introduce themselves and their background.'
  } else if (round === 'resume') {
    if (resume) {
      const projectsStr = resume.projects?.length ? `Their projects: ${resume.projects.slice(0, 2).join('; ')}` : ''
      const techsStr = resume.technologies?.length ? `Technologies: ${resume.technologies.slice(0, 5).join(', ')}` : ''
      const companiesStr = resume.companies?.length ? `Companies: ${resume.companies.slice(0, 2).join(', ')}` : ''
      
      userPrompt = `${projectsStr}\n${techsStr}\n${companiesStr}
Ask about one specific project or technology they mentioned. Be targeted: ask "why this tech?" or "what was the challenge?" Don't ask generic questions.`
    } else {
      userPrompt = 'Ask about their recent work experience and a specific project they worked on.'
    }
  } else if (round === 'technical') {
    const followUp = previousAnswer ? `The candidate just answered: "${previousAnswer}"` : ''
    const weakness = weak_topics.length > 0 ? `Focus on these weak areas: ${weak_topics.join(', ')}` : ''
    const techContext = resume?.technologies?.length ? `Their skills include: ${resume.technologies.slice(0, 5).join(', ')}` : ''
    
    userPrompt = `${techContext}
${followUp}
${weakness}
Ask a technical question relevant to ${type} interviews. If they mentioned a weakness, probe deeper there. Be challenging.`
  } else if (round === 'behavioral') {
    userPrompt = 'Ask a behavioral question using the STAR format (Situation, Task, Action, Result). Make it realistic about a conflict or challenge they faced. Be direct.'
  } else if (round === 'closing') {
    userPrompt = 'Give them a chance to ask questions. Be brief and professional.'
  } else {
    userPrompt = 'Ask the next question to continue the interview. Be challenging and specific.'
  }

  try {
    const response = await fetch(`${OPENROUTER_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'http://localhost:4000',
        'X-Title': 'VisionAI Interview'
      },
      body: JSON.stringify({
        model: 'deepseek/deepseek-chat',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: 0.7,
        max_tokens: 150
      })
    })

    const data = await response.json()
    if (data.error) {
      console.error('OpenRouter error:', data.error)
      return null
    }
    return data.choices[0].message.content.trim()
  } catch (err) {
    console.error('LLM call failed:', err)
    return null
  }
}

async function detectWeakness(answer, question) {
  if (!OPENROUTER_API_KEY) return null

  try {
    const response = await fetch(`${OPENROUTER_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'http://localhost:4000',
        'X-Title': 'VisionAI Interview'
      },
      body: JSON.stringify({
        model: 'deepseek/deepseek-chat',
        messages: [
          { role: 'system', content: 'You are evaluating a technical interview answer. Identify ONE key weakness in 1-2 words, or respond NULL if strong.' },
          { role: 'user', content: `Question: "${question}"\nAnswer: "${answer}"\n\nWhat is the main weakness (1-2 words) or NULL?` }
        ],
        temperature: 0.5,
        max_tokens: 30
      })
    })

    const data = await response.json()
    if (data.error) return null
    
    const weakness = data.choices[0].message.content.toLowerCase().trim()
    if (weakness.includes('null') || weakness === 'null') return null
    return weakness.substring(0, 30) // Limit to 30 chars
  } catch (err) {
    console.error('Weakness detection failed:', err)
    return null
  }
}

module.exports = { generateQuestion, detectWeakness }

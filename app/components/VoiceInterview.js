import { useState, useRef, useEffect } from 'react'
import { Button } from './Button'
import { Card } from './Card'

export function VoiceInterview({ interviewId, currentQuestion, onAnswerComplete, isLoading }) {
  const [isRecording, setIsRecording] = useState(false)
  const [recordingTime, setRecordingTime] = useState(0)
  const [audioURL, setAudioURL] = useState(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [transcribedText, setTranscribedText] = useState('')
  const [error, setError] = useState(null)
  
  const mediaRecorderRef = useRef(null)
  const audioChunksRef = useRef([])
  const timerRef = useRef(null)
  const streamRef = useRef(null)

  // Initialize audio recording when component mounts
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop())
      }
      if (timerRef.current) {
        clearInterval(timerRef.current)
      }
    }
  }, [])

  async function startRecording() {
    try {
      setError(null)
      setTranscribedText('')
      setAudioURL(null)
      audioChunksRef.current = []
      
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream
      
      const mediaRecorder = new (window.MediaRecorder || MediaRecorder)(stream)
      mediaRecorderRef.current = mediaRecorder
      
      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          audioChunksRef.current.push(e.data)
        }
      }
      
      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' })
        const url = URL.createObjectURL(audioBlob)
        setAudioURL(url)
        
        // Auto-transcribe after recording stops
        await transcribeAudio(audioBlob)
      }
      
      mediaRecorder.start()
      setIsRecording(true)
      setRecordingTime(0)
      
      timerRef.current = setInterval(() => {
        setRecordingTime(t => t + 1)
      }, 1000)
    } catch (err) {
      setError('Microphone access denied')
      console.error('Recording error:', err)
    }
  }

  function stopRecording() {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop()
      setIsRecording(false)
      clearInterval(timerRef.current)
      
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop())
      }
    }
  }

  async function transcribeAudio(audioBlob) {
    setIsProcessing(true)
    try {
      // Send raw audio bytes and set the Content-Type to the recorded blob's type
      const contentType = audioBlob.type || 'audio/wav'
      const res = await fetch('http://localhost:4000/interview/transcribe', {
        method: 'POST',
        headers: { 'Content-Type': contentType },
        body: audioBlob
      })
      
      if (!res.ok) {
        throw new Error('Transcription failed')
      }
      
      const data = await res.json()
      setTranscribedText(data.text)
    } catch (err) {
      setError('Transcription failed: ' + err.message)
      console.error('Transcription error:', err)
    } finally {
      setIsProcessing(false)
    }
  }

  async function submitVoiceAnswer() {
    if (!transcribedText.trim() || isLoading || isProcessing) return
    
    try {
      const res = await fetch('http://localhost:4000/interview/answer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: interviewId, answer: transcribedText })
      })
      
      if (!res.ok) {
        throw new Error('Failed to submit answer')
      }
      
      const data = await res.json()
      
      // Synthesize and play the response
      await synthesizeAndPlay(data.nextQuestion)
      
      onAnswerComplete(data.nextQuestion)
    } catch (err) {
      setError('Failed to submit answer: ' + err.message)
      console.error('Submit error:', err)
    }
  }

  async function synthesizeAndPlay(text) {
    try {
      const res = await fetch('http://localhost:4000/interview/synthesize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text })
      })
      
      if (!res.ok) {
        throw new Error('Synthesis failed')
      }
      
      const audioBlob = await res.blob()
      const audioUrl = URL.createObjectURL(audioBlob)
      const audio = new Audio(audioUrl)
      audio.play()
    } catch (err) {
      console.error('Synthesis error:', err)
      // Fallback to browser SpeechSynthesis so the user still gets a voice response
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel() // Cancel any ongoing speech
        const utterance = new SpeechSynthesisUtterance(text)
        const voices = window.speechSynthesis.getVoices()
        // Find a natural English voice if possible, otherwise default to first available
        const englishVoice = voices.find(v => v.lang.startsWith('en-US') && v.name.includes('Natural')) || 
                             voices.find(v => v.lang.startsWith('en'))
        if (englishVoice) {
          utterance.voice = englishVoice
        }
        utterance.rate = 1.0
        utterance.pitch = 1.0
        window.speechSynthesis.speak(utterance)
      }
    }
  }

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  return (
    <Card className="mb-6">
      <h3 className="text-lg font-bold text-gray-800 mb-4">Voice Answer</h3>
      
      <div className="bg-white rounded-lg border border-gray-200 p-6 mb-4">
        <div className="text-center mb-6">
          <p className="text-sm text-gray-600 mb-3">Interviewer:</p>
          <p className="text-base text-gray-800 italic">{currentQuestion}</p>
        </div>
        
        <div className="flex flex-col items-center gap-4">
          {/* Recording controls */}
          <div className="flex gap-3">
            {!isRecording ? (
              <Button
                onClick={startRecording}
                disabled={isProcessing || isLoading}
                className="bg-red-600 hover:bg-red-700"
              >
                🎤 Start Recording
              </Button>
            ) : (
              <>
                <Button
                  onClick={stopRecording}
                  className="bg-orange-600 hover:bg-orange-700"
                >
                  ⏹️ Stop ({formatTime(recordingTime)})
                </Button>
              </>
            )}
          </div>
          
          {/* Audio playback */}
          {audioURL && (
            <div className="w-full">
              <audio
                src={audioURL}
                controls
                className="w-full rounded-lg border border-gray-300"
              />
            </div>
          )}
          
          {/* Transcribed text display/edit */}
          {transcribedText && (
            <div className="w-full">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Your Answer (Edit if needed):
              </label>
              <textarea
                value={transcribedText}
                onChange={(e) => setTranscribedText(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                rows="4"
              />
            </div>
          )}
          
          {/* Processing indicator */}
          {isProcessing && (
            <p className="text-sm text-gray-600">Processing audio...</p>
          )}
          
          {/* Error display */}
          {error && (
            <p className="text-sm text-red-600">{error}</p>
          )}
          
          {/* Submit button */}
          {transcribedText && (
            <Button
              onClick={submitVoiceAnswer}
              disabled={isProcessing || isLoading || !transcribedText.trim()}
              className="w-full bg-blue-600 hover:bg-blue-700"
            >
              {isLoading ? 'Sending...' : 'Submit Answer'}
            </Button>
          )}
        </div>
      </div>
      
      <p className="text-xs text-gray-500 text-center">
        💡 Tip: Speak clearly. You can edit the transcription before submitting.
      </p>
    </Card>
  )
}

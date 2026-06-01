// Voice processing wrapper - spawns Python processes for STT/TTS
const { spawn } = require('child_process')
const path = require('path')
const fs = require('fs')
const os = require('os')

class VoiceProcessor {
  constructor() {
    this.pythonScriptDir = path.join(__dirname, 'python_scripts')
    this.tempAudioDir = path.join(os.tmpdir(), 'visionai_audio')

    if (!fs.existsSync(this.pythonScriptDir)) {
      fs.mkdirSync(this.pythonScriptDir, { recursive: true })
    }
    if (!fs.existsSync(this.tempAudioDir)) {
      fs.mkdirSync(this.tempAudioDir, { recursive: true })
    }
  }

  readJsonFile(filePath) {
    const raw = fs.readFileSync(filePath, 'utf8')
    return JSON.parse(raw)
  }

  async transcribeAudio(audioBuffer) {
    return new Promise((resolve, reject) => {
      const tempAudioPath = path.join(this.tempAudioDir, `audio_${Date.now()}.wav`)
      const resultPath = path.join(this.tempAudioDir, `stt_${Date.now()}.json`)
      fs.writeFileSync(tempAudioPath, audioBuffer)

      const safeTempAudioPath = tempAudioPath.replace(/\\/g, '/')
      const safeResultPath = resultPath.replace(/\\/g, '/')
      const sttScript = [
        'import sys',
        'import json',
        'try:',
        '    from faster_whisper import WhisperModel',
        '    model = WhisperModel("base", device="cpu", compute_type="int8")',
        '    segments, info = model.transcribe(sys.argv[1], language="en")',
        '    text = " ".join([segment.text for segment in segments])',
        '    result = {"status": "success", "text": text}',
        'except Exception as e:',
        '    result = {"status": "error", "message": str(e)}',
        'with open(sys.argv[2], "w", encoding="utf-8") as handle:',
        '    json.dump(result, handle)',
      ].join('\n')

      const pythonProcess = spawn('python', ['-c', sttScript, safeTempAudioPath, safeResultPath])
      let error = ''

      pythonProcess.stderr.on('data', (data) => {
        error += data.toString()
      })

      pythonProcess.on('close', (code) => {
        try {
          fs.unlinkSync(tempAudioPath)
        } catch (e) {}

        if (code === 0) {
          try {
            const result = this.readJsonFile(resultPath)
            try {
              fs.unlinkSync(resultPath)
            } catch (e) {}
            if (result.status === 'success') {
              resolve(result.text)
            } else {
              reject(new Error(result.message))
            }
          } catch (e) {
            reject(new Error(`Failed to parse STT output: ${e.message}`))
          }
        } else {
          reject(new Error(`STT process failed: ${error}`))
        }
      })

      pythonProcess.on('error', (err) => {
        reject(err)
      })
    })
  }

  async synthesizeSpeech(text, voice = 'af_heart') {
    return new Promise((resolve, reject) => {
      const tempOutputPath = path.join(this.tempAudioDir, `output_${Date.now()}.wav`)
      const resultPath = path.join(this.tempAudioDir, `tts_${Date.now()}.json`)

      const safeTempOutputPath = tempOutputPath.replace(/\\/g, '/')
      const safeResultPath = resultPath.replace(/\\/g, '/')
      const ttsScript = [
        'import sys',
        'import json',
        'import traceback',
        'try:',
        '    from kokoro import KPipeline',
        '    import soundfile as sf',
        '    import numpy as np',
        '',
        '    pipeline = KPipeline(lang_code="a")',
        '    text = sys.argv[1]',
        '    voice = sys.argv[2] if len(sys.argv) > 2 else "af_heart"',
        '    out_path = sys.argv[3]',
        '    result_path = sys.argv[4]',
        '    generator = pipeline(text, voice=voice, speed=1)',
        '',
        '    audio_chunks = []',
        '    for count, (gs, ps, audio) in enumerate(generator):',
        '        audio_chunks.append(audio)',
        '',
        '    if audio_chunks:',
        '        final_audio = np.concatenate(audio_chunks)',
        '        sf.write(out_path, final_audio, 24000)',
        '        result = {"status": "success", "file": out_path}',
        '    else:',
        '        result = {"status": "error", "message": "No audio generated"}',
        'except Exception as e:',
        '    result = {"status": "error", "message": str(e) + " - " + traceback.format_exc()}',
        'with open(result_path, "w", encoding="utf-8") as handle:',
        '    json.dump(result, handle)',
      ].join('\n')

      const pythonProcess = spawn('python', ['-c', ttsScript, text, voice, safeTempOutputPath, safeResultPath])
      let error = ''

      pythonProcess.stderr.on('data', (data) => {
        error += data.toString()
      })

      pythonProcess.on('close', (code) => {
        if (code === 0) {
          try {
            const result = this.readJsonFile(resultPath)
            try {
              fs.unlinkSync(resultPath)
            } catch (e) {}

            if (result.status === 'success') {
              const audioBuffer = fs.readFileSync(result.file)
              try {
                fs.unlinkSync(result.file)
              } catch (e) {}
              resolve(audioBuffer)
            } else {
              reject(new Error(result.message))
            }
          } catch (e) {
            reject(new Error(`Failed to parse TTS output: ${e.message}`))
          }
        } else {
          reject(new Error(`TTS process failed: ${error}`))
        }
      })

      pythonProcess.on('error', (err) => {
        reject(err)
      })
    })
  }

  async textToSpeechBuffer(text) {
    return this.synthesizeSpeech(text)
  }

  async speechToTextBuffer(audioBuffer) {
    return this.transcribeAudio(audioBuffer)
  }

  cleanup() {
    try {
      const files = fs.readdirSync(this.tempAudioDir)
      files.forEach((file) => {
        const filePath = path.join(this.tempAudioDir, file)
        if (fs.statSync(filePath).isFile()) {
          fs.unlinkSync(filePath)
        }
      })
    } catch (e) {
      console.error('Cleanup error:', e.message)
    }
  }
}

module.exports = new VoiceProcessor()
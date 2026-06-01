export function FeedbackReport({ report, onRestart }) {
  if (!report) return null

  const getScoreColor = (score) => {
    if (score >= 80) return 'text-green-600'
    if (score >= 70) return 'text-blue-600'
    if (score >= 60) return 'text-yellow-600'
    return 'text-red-600'
  }

  const getScoreBg = (score) => {
    if (score >= 80) return 'bg-green-50'
    if (score >= 70) return 'bg-blue-50'
    if (score >= 60) return 'bg-yellow-50'
    return 'bg-red-50'
  }

  return (
    <div className="bg-white rounded-lg shadow-lg p-8 max-w-4xl mx-auto">
      <h2 className="text-3xl font-bold text-gray-800 mb-6">Interview Feedback</h2>

      {/* Overall Score */}
      <div className={`${getScoreBg(report.overallScore)} rounded-lg p-6 mb-8 border-l-4 border-gray-400`}>
        <div className="flex items-end gap-6">
          <div>
            <p className="text-gray-600 text-sm mb-1">Overall Performance</p>
            <p className={`text-5xl font-bold ${getScoreColor(report.overallScore)}`}>
              {report.overallScore}/100
            </p>
            <p className="text-lg text-gray-700 mt-2 font-semibold">{report.performanceTier}</p>
          </div>
          <div className="flex-1">
            <div className="bg-gray-200 rounded-full h-3 mb-4">
              <div
                className={`h-3 rounded-full transition-all ${
                  report.overallScore >= 80 ? 'bg-green-600' :
                  report.overallScore >= 70 ? 'bg-blue-600' :
                  report.overallScore >= 60 ? 'bg-yellow-600' : 'bg-red-600'
                }`}
                style={{ width: `${report.overallScore}%` }}
              />
            </div>
            <p className="text-sm text-gray-600">{report.totalAnswers} questions answered</p>
          </div>
        </div>
      </div>

      {/* Interview Context - Phase 5 */}
      {report.personality && (
        <div className="bg-purple-50 rounded-lg p-4 mb-8 border border-purple-200">
          <div className="grid grid-cols-3 gap-4">
            <div>
              <p className="text-sm text-gray-600">Interviewer Type</p>
              <p className="font-semibold text-gray-800">{report.personality}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Interruptions</p>
              <p className="font-semibold text-gray-800">{report.interruptCount || 0}x</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Pressure Score</p>
              <p className="font-semibold text-gray-800">{report.pressureScore || 0}</p>
            </div>
          </div>
          {report.feedback && (
            <div className="mt-3 text-sm text-gray-700 bg-white rounded p-3">
              <p><strong>Communication:</strong> {report.feedback.vagueness}</p>
              <p className="mt-1"><strong>Pressure Handling:</strong> {report.feedback.pressureHandling}</p>
            </div>
          )}
        </div>
      )}

      {/* Category Scores */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <ScoreCard title="Communication" score={report.scores.communication} />
        <ScoreCard title="Confidence" score={report.scores.confidence} />
        <ScoreCard title="Technical Depth" score={report.scores.technicalDepth} />
      </div>

      {/* Strengths */}
      {report.strengths?.length > 0 && (
        <div className="mb-8">
          <h3 className="text-xl font-bold text-gray-800 mb-3">Strengths</h3>
          <div className="space-y-2">
            {report.strengths.map((strength, i) => (
              <div key={i} className="flex items-start gap-3 bg-green-50 p-3 rounded-lg">
                <span className="text-green-600 text-xl">✓</span>
                <p className="text-gray-800">{strength}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Weak Areas */}
      {report.weakAreas?.length > 0 && (
        <div className="mb-8">
          <h3 className="text-xl font-bold text-gray-800 mb-3">Areas for Improvement</h3>
          <div className="space-y-2">
            {report.weakAreas.map((area, i) => (
              <div key={i} className="flex items-start gap-3 bg-yellow-50 p-3 rounded-lg">
                <span className="text-yellow-600 text-xl">⚠</span>
                <p className="text-gray-800">{area}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recommendations */}
      {report.recommendations?.length > 0 && (
        <div className="mb-8">
          <h3 className="text-xl font-bold text-gray-800 mb-3">Recommendations</h3>
          <div className="space-y-3">
            {report.recommendations.slice(0, 5).map((rec, i) => (
              <div key={i} className="border-l-4 border-blue-600 bg-blue-50 p-4 rounded">
                <p className="font-semibold text-gray-800 text-sm mb-1">{rec.category}</p>
                <p className="text-gray-700">{rec.suggestion}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex gap-4 pt-6 border-t border-gray-200">
        <button
          onClick={onRestart}
          className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
        >
          Take Another Interview
        </button>
        <button
          onClick={() => {
            const reportText = JSON.stringify(report, null, 2)
            const element = document.createElement('a')
            element.setAttribute('href', 'data:text/plain;charset=utf-8,' + encodeURIComponent(reportText))
            element.setAttribute('download', 'interview-feedback.json')
            element.style.display = 'none'
            document.body.appendChild(element)
            element.click()
            document.body.removeChild(element)
          }}
          className="flex-1 px-6 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors font-medium"
        >
          Download Report
        </button>
      </div>
    </div>
  )
}

function ScoreCard({ title, score }) {
  const color = score >= 80 ? 'green' : score >= 70 ? 'blue' : score >= 60 ? 'yellow' : 'red'
  const colorMap = {
    green: 'bg-green-100 text-green-700 border-green-300',
    blue: 'bg-blue-100 text-blue-700 border-blue-300',
    yellow: 'bg-yellow-100 text-yellow-700 border-yellow-300',
    red: 'bg-red-100 text-red-700 border-red-300'
  }

  return (
    <div className={`${colorMap[color]} border rounded-lg p-4 text-center`}>
      <p className="text-sm font-medium text-gray-700 mb-2">{title}</p>
      <p className="text-3xl font-bold">{score}</p>
      <p className="text-xs text-gray-600 mt-1">
        {score >= 80 ? 'Excellent' : score >= 70 ? 'Good' : score >= 60 ? 'Fair' : 'Needs Work'}
      </p>
    </div>
  )
}

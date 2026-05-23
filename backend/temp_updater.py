import re
import traceback

path = r"D:\Career_Assistance\frontend\app\interview-coach\session\page.js"
with open(path, "r", encoding="utf-8") as f:
    code = f.read()

try:
    if "const [timeLeft, setTimeLeft]" not in code:
        code = code.replace("const [isPlaying,   setIsPlaying]   = useState(false)", 
                            "const [isPlaying,   setIsPlaying]   = useState(false)\n  const [timeLeft, setTimeLeft] = useState(120)")

    timer_effect = """
  // Timer effect
  useEffect(() => {
    let timer = null
    if (phase === 'recording' && timeLeft > 0) {
      timer = setInterval(() => {
        setTimeLeft(t => t - 1)
      }, 1000)
    } else if (phase === 'recording' && timeLeft === 0) {
      handleSubmit() // Auto-submit when time is up
    }
    return () => clearInterval(timer)
  }, [phase, timeLeft])
"""
    if "timeLeft > 0" not in code:
        code = code.replace("// recording phase: start mic + timer + visualizer", timer_effect + "\n  // recording phase: start mic + timer + visualizer")

    code = code.replace("setPhase('recording')", "{ setPhase('recording'); setTimeLeft(120); }")

    # The handleSubmit method in page.js handles setting feedback
    # We want to replace everything from `const entry = {` inside `handleSubmit` up to `// read eval out loud`
    start_str = "const entry = {"
    end_str = "} finally {"
    
    start_idx = code.find(start_str, code.find("const handleSubmit = "))
    end_idx = code.find(end_str, start_idx)
    
    if start_idx != -1 and end_idx != -1:
        replacement = """const entry = {
          question: currentQ.question,
          answer: userAnswer,
          technical_accuracy: evalResult?.technical_accuracy ?? 0,
          communication: evalResult?.communication ?? 0,
          confidence: evalResult?.confidence ?? 0,
          problem_solving: evalResult?.problem_solving ?? 0,
          completeness: evalResult?.completeness ?? 0,
          overall_score: evalResult?.score ?? evalResult?.overall_score ?? 0,
          feedback: evalResult?.feedback ?? evalError,
          ideal_answer: evalResult?.correct_answer ?? evalResult?.ideal_answer ?? null,
          strengths: evalResult?.resume_keyword_hits ?? [],
          weaknesses: [],
          evaluated: !!evalResult,
        }
        setAnswers(prev => [...prev, entry])
        submittedKeysRef.current.add(submitKey)
        
        const isLast = idx >= questions.length - 1
        if (isLast) {
          setPhase('done')
          router.push(`/dashboard/result?session_id=${sessionId}`)
        } else {
          setIdx(i => i + 1)
          setPhase('speaking')
        }
      """
        code = code[:start_idx] + replacement + code[end_idx:]

    code = code.replace("Evaluating response", "Analyzing response...")
    
    # Hide the Live Feedback Component completely
    # Find {isResult && feedback && (
    fb_start = code.find("{isResult && feedback && (")
    if fb_start != -1:
        fb_end = code.find(")}", fb_start)
        if fb_end != -1:
            code = code[:fb_start] + code[fb_end+2:]

    # Add Timer to UI
    timer_display = """
                  {isRecording && (
                    <div className="mt-4 flex items-center justify-center gap-2 text-primary font-bold">
                      <span className="material-symbols-outlined">timer</span>
                      <span>{Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}</span>
                    </div>
                  )}
"""
    if "timeLeft / 60" not in code:
        code = code.replace("{isProcessing && (", timer_display + '\n                  {isProcessing && (')

    with open(path, "w", encoding="utf-8") as f:
        f.write(code)

    print("Success. Length written:", len(code))
except Exception as e:
    print(traceback.format_exc())

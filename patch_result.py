import re

path = r"D:\Career_Assistance\frontend\app\dashboard\result\page.js"
with open(path, "r", encoding="utf-8") as f:
    text = f.read()

text = text.replace("export default function ResultDashboardPage() {", "function ResultDashboardContent() {")
text = text.replace("import { useEffect, useState } from 'react'", "import { useEffect, useState, Suspense } from 'react'")

append_text = """

export default function ResultDashboardPage() {
  return (
    <div className="bg-surface text-on-surface min-h-screen">
      <Suspense fallback={
        <div className="min-h-screen flex items-center justify-center">
            <span className="material-symbols-outlined animate-spin text-[48px] text-primary">sync</span>
        </div>
      }>
        <ResultDashboardContent />
      </Suspense>
    </div>
  )
}
"""

with open(path, "w", encoding="utf-8") as f:
    f.write(text + append_text)

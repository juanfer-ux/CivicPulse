import { useEffect, useState } from 'react'
import { fetchProblemDetail, type ProblemDetailData } from '@/lib/problems'

/** One fetch per recurrence however many modules show it (the detail is five queries). */
const cache = new Map<string, ProblemDetailData>()
/** A recurrence's whole history, fetched once and shared by the modules and the answers; `open` is the detail the panel already loaded, when this recurrence is the open one. */
export function useProblemDetail(problemId: string, open: ProblemDetailData | null = null) {
  const [loaded, setLoaded] = useState<{ id: string; detail: ProblemDetailData } | null>(null)
  const have = open ?? cache.get(problemId)
  useEffect(() => {
    if (have) return
    let stale = false
    fetchProblemDetail(problemId).then((d) => {
      if (stale) return
      cache.set(problemId, d)
      setLoaded({ id: problemId, detail: d })
    })
    return () => {
      stale = true
    }
  }, [problemId, have])
  return have ?? (loaded?.id === problemId ? loaded.detail : null)
}

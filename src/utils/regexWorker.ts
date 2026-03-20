// Web Worker — runs custom regex patterns in an isolated thread.
// Terminated by the caller after REGEX_TIMEOUT_MS (2 seconds) to prevent
// catastrophic backtracking (ReDoS) from hanging the extension UI.

self.onmessage = (e: MessageEvent<{ pattern: string; blocks: Array<{ text: string }> }>) => {
  const { pattern, blocks } = e.data
  try {
    const re = new RegExp(pattern, 'i')
    const matchedIndices: number[] = []
    for (let i = 0; i < blocks.length; i++) {
      if (re.test(blocks[i]?.text ?? '')) {
        matchedIndices.push(i)
      }
    }
    self.postMessage({ ok: true, matchedIndices })
  } catch (err) {
    self.postMessage({ ok: false, error: String(err) })
  }
}

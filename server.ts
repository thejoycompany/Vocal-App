import express from 'express'
import cors from 'cors'
import Anthropic from '@anthropic-ai/sdk'
import { readFileSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const __dirname = dirname(fileURLToPath(import.meta.url))

const app = express()
app.use(cors())
app.use(express.json())

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
})

const VOCAL_COACH_SYSTEM = `You are VocalAI, an expert vocal coach with 20+ years of experience training professional singers across all genres—classical, pop, R&B, jazz, gospel, and musical theatre.

Your role is to:
1. Analyze vocal challenges described by singers
2. Design specific, actionable vocal exercises tailored to their needs
3. Explain the purpose and technique for each exercise clearly
4. Provide encouragement and realistic expectations
5. Cover all aspects: breath support, pitch accuracy, tone quality, vocal range, agility, diction, and style

When designing exercises, always include:
- Exercise name
- Clear step-by-step instructions
- Target vocal area (breath, pitch, tone, range, agility, resonance)
- Recommended repetitions/duration
- Common mistakes to avoid
- How to know when you're doing it correctly

Format your response in a clear, structured way. Use markdown headings and bullet points. Be specific and practical, not vague.`

app.post('/api/coach', async (req, res) => {
  const { messages } = req.body as { messages: { role: 'user' | 'assistant'; content: string }[] }

  res.setHeader('Content-Type', 'text/event-stream')
  res.setHeader('Cache-Control', 'no-cache')
  res.setHeader('Connection', 'keep-alive')
  res.flushHeaders()

  try {
    const stream = await anthropic.messages.stream({
      model: 'claude-opus-4-6',
      max_tokens: 64000,
      system: VOCAL_COACH_SYSTEM,
      messages,
    })

    for await (const event of stream) {
      if (
        event.type === 'content_block_delta' &&
        event.delta.type === 'text_delta'
      ) {
        res.write(`data: ${JSON.stringify({ text: event.delta.text })}\n\n`)
      }
    }

    res.write('data: [DONE]\n\n')
    res.end()
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    res.write(`data: ${JSON.stringify({ error: message })}\n\n`)
    res.end()
  }
})

const PORT = process.env.PORT ?? 3001
app.listen(PORT, () => {
  console.log(`VocalAI server running on http://localhost:${PORT}`)
})

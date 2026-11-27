/**
 * The page lists the stand-ins the visible text uses (`[Persona A]`,
 * `[Domicilio A]`), never an original: the label → name map is not stored.
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@/collections/Documents', () => ({ enqueueIngestForDoc: vi.fn(), mayReadGatedOriginal: () => true }))
vi.mock('./graph/documentGraph', () => ({ rebuildDocumentGraph: vi.fn(), purgeDocumentGraph: vi.fn() }))
vi.mock('./aiClient', () => ({ getAdminAIClient: () => ({}) }))

import { viewOf } from './anonymisationControls'

const off = { value: false, source: 'default' }
const SWITCHES = { keepDocumentAuthor: off, keepCitedAuthors: off, keepPublicFigures: off } as never

const view = (extra: Record<string, unknown>) =>
  viewOf({ id: 10, name: 'x.pdf', contentKind: 'documento', anonymise: true, ...extra }, SWITCHES, true)

describe('viewOf — standIns', () => {
  it('distinct labels in order of first appearance', () => {
    const v = view({
      anonymisationStatus: 'ready',
      redactedText: '[Persona B] y [Persona A] en [Domicilio A]; luego [Persona B] y [Persona AB]. [Dato omitido]',
    })
    expect(v.standIns).toEqual({ persons: ['[Persona B]', '[Persona A]', '[Persona AB]'], addresses: ['[Domicilio A]'] })
  })

  it('🔴 nothing from a text that is not cleared (held)', () => {
    const v = view({ anonymisationStatus: 'held', redactedText: '[Persona A]' })
    expect(v.standIns).toEqual({ persons: [], addresses: [] })
  })
})

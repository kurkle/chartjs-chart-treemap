import type { DrawRect } from '../geometry.js'
import type {
  LabelAlign,
  TreemapDataPoint,
  TreemapLayoutOptions,
  TreemapOptions,
  TreemapScriptableContext,
} from '../types.js'

import TreemapElement from '../element.js'
import { drawText, getCaptionHeight, shouldDrawCaption } from './index.js'

type MockCall = [string, ...unknown[]]

const fontSize = (font: string | undefined) => {
  const match = /(\d+(?:\.\d+)?)px/.exec(font || '')
  return match ? Number(match[1]) : 12
}

function createCtx() {
  const calls: MockCall[] = []
  const ctx: any = {
    beginPath: () => calls.push(['beginPath']),
    clip: () => calls.push(['clip']),
    fillText: (text: string, x: number, y: number) =>
      calls.push(['fillText', text, x, y, ctx.font]),
    lineTo: (x: number, y: number) => calls.push(['lineTo', x, y]),
    // 10px per character at the default 12px font, and proportional below that,
    // so a test can tell whether shrinking the font actually re-measured.
    measureText: (text: string) => ({
      width: text.length * 10 * (fontSize(ctx.font) / 12),
    }),
    moveTo: (x: number, y: number) => calls.push(['moveTo', x, y]),
    rect: (x: number, y: number, w: number, h: number) => calls.push(['rect', x, y, w, h]),
    restore: () => calls.push(['restore']),
    save: () => calls.push(['save']),
    setLineDash: (dash: number[]) => calls.push(['setLineDash', dash]),
    stroke: () => calls.push(['stroke']),
  } as unknown as CanvasRenderingContext2D
  return { calls, ctx }
}

function createRect(rect: Partial<DrawRect> = {}): DrawRect {
  return {
    h: 100,
    radius: { bottomLeft: 0, bottomRight: 0, topLeft: 0, topRight: 0 },
    w: 100,
    x: 0,
    y: 0,
    ...rect,
  }
}

function createData(point: Partial<TreemapDataPoint> = {}): TreemapDataPoint {
  return {
    h: 100,
    s: 0,
    v: 7,
    w: 100,
    x: 0,
    y: 0,
    ...point,
  }
}

function createLayout(layout: Partial<TreemapLayoutOptions> = {}): TreemapLayoutOptions {
  return {
    displayMode: 'containerBoxes',
    rtl: false,
    spacing: 0,
    ...layout,
  }
}

function createOptions(options: Partial<TreemapOptions> = {}): TreemapOptions {
  return {
    backgroundColor: 'blue',
    borderColor: 'red',
    borderRadius: 0,
    borderWidth: 0,
    captions: {
      align: 'left',
      color: 'black',
      display: true,
      font: { size: 12 },
      formatter: (ctx: TreemapScriptableContext) => ctx.raw.g || '',
      padding: 3,
    },
    labels: {
      align: 'center',
      color: 'black',
      display: true,
      font: { size: 12 },
      formatter: (ctx: TreemapScriptableContext) => `${ctx.raw.v}`,
      overflow: 'cut',
      padding: 3,
      position: 'middle',
    },
    ...options,
  }
}

function createElement() {
  return new TreemapElement({ height: 100, width: 100, x: 0, y: 0 })
}

describe('text', () => {
  describe('caption helpers', () => {
    it('determines if captions fit', () => {
      expect(shouldDrawCaption('containerBoxes', { h: 100, w: 100 }, { display: false })).toBe(
        false
      )
      expect(shouldDrawCaption('headerBoxes', { h: 1, w: 1 }, { display: true })).toBe(true)
      expect(
        shouldDrawCaption('containerBoxes', { h: 8, w: 8 }, { display: true, font: { size: 12 } })
      ).toBe(false)
      expect(
        shouldDrawCaption(
          'containerBoxes',
          { h: 100, w: 100 },
          { display: true, font: { size: 12 } }
        )
      ).toBe(true)
    })

    it('calculates caption height', () => {
      expect(getCaptionHeight('containerBoxes', { h: 100 }, { lineHeight: 10 }, 2)).toBe(14)
      expect(getCaptionHeight('headerBoxes', { h: 15 }, { lineHeight: 10 }, 2)).toBe(5)
      expect(getCaptionHeight('headerBoxes', { h: 100 }, { lineHeight: 10 }, 2)).toBe(14)
    })
  })

  describe('drawText', () => {
    it('skips empty labels', () => {
      const { calls, ctx } = createCtx()
      const options = createOptions({
        labels: { ...createOptions().labels, formatter: () => '' },
      })

      drawText(
        ctx,
        createRect(),
        options,
        createData({ _data: {}, isLeaf: true }),
        createElement(),
        createLayout()
      )

      expect(calls.find((call) => call[0] === 'fillText')).toBeUndefined()
    })

    it('hides labels that do not fit hidden overflow', () => {
      const { calls, ctx } = createCtx()
      const options = createOptions({
        labels: {
          ...createOptions().labels,
          formatter: () => 'this label is too long',
          overflow: 'hidden',
        },
      })

      drawText(
        ctx,
        createRect(),
        options,
        createData({ _data: {}, isLeaf: true }),
        createElement(),
        createLayout()
      )

      expect(calls.find((call) => call[0] === 'fillText')).toBeUndefined()
    })

    it('fits labels when overflow is fit', () => {
      const { calls, ctx } = createCtx()
      const options = createOptions({
        labels: {
          ...createOptions().labels,
          formatter: () => 'this label is too long',
          overflow: 'fit',
        },
      })

      drawText(
        ctx,
        createRect(),
        options,
        createData({ _data: {}, isLeaf: true }),
        createElement(),
        createLayout()
      )

      expect(calls).toContainEqual(expect.arrayContaining(['fillText', 'this label is too long']))
      const drawn = calls.find((call) => call[0] === 'fillText')
      expect(fontSize(drawn?.[4] as string)).toBeLessThan(12)
    })

    it('draws static label formatter values', () => {
      const { calls, ctx } = createCtx()
      const options = createOptions({
        labels: {
          ...createOptions().labels,
          formatter: 'static',
        },
      })

      drawText(
        ctx,
        createRect(),
        options,
        createData({ _data: {}, isLeaf: true }),
        createElement(),
        createLayout()
      )

      expect(calls).toContainEqual(expect.arrayContaining(['fillText', 'static']))
    })

    it('positions labels at top and right', () => {
      const { calls, ctx } = createCtx()
      const options = createOptions({
        labels: {
          ...createOptions().labels,
          align: 'right',
          formatter: () => 'top',
          position: 'top',
        },
      })

      drawText(
        ctx,
        createRect(),
        options,
        createData({ _data: {}, isLeaf: true }),
        createElement(),
        createLayout()
      )

      expect(calls.find((item) => item[0] === 'fillText')).toEqual(
        expect.arrayContaining(['fillText', 'top', 97])
      )
    })

    it('positions labels at bottom', () => {
      const { calls, ctx } = createCtx()
      const options = createOptions({
        labels: {
          ...createOptions().labels,
          formatter: () => 'bottom',
          position: 'bottom',
        },
      })

      drawText(
        ctx,
        createRect(),
        options,
        createData({ _data: {}, isLeaf: true }),
        createElement(),
        createLayout()
      )

      expect(calls).toContainEqual(expect.arrayContaining(['fillText', 'bottom']))
    })

    it('truncates captions to fit available width', () => {
      const { calls, ctx } = createCtx()
      const options = createOptions({
        captions: {
          ...createOptions().captions,
          formatter: 'long caption text',
        },
      })

      drawText(
        ctx,
        createRect({ w: 60 }),
        options,
        createData({ _data: { children: [{}] }, g: 'group', l: 0 }),
        createElement(),
        createLayout()
      )

      expect(calls).toContainEqual(expect.arrayContaining(['fillText', 'lo...']))
    })

    it('skips captions when font is taller than the rect', () => {
      const { calls, ctx } = createCtx()
      const options = createOptions({
        captions: {
          ...createOptions().captions,
          font: { size: 30 },
          formatter: 'caption',
        },
      })

      drawText(
        ctx,
        createRect({ h: 10 }),
        options,
        createData({ _data: { children: [{}] }, g: 'group', l: 0 }),
        createElement(),
        createLayout({ displayMode: 'headerBoxes' })
      )

      expect(calls.find((call) => call[0] === 'fillText')).toBeUndefined()
    })

    it('skips captions without text', () => {
      const { calls, ctx } = createCtx()
      const options = createOptions({
        captions: {
          ...createOptions().captions,
          formatter: '',
        },
      })

      drawText(
        ctx,
        createRect(),
        options,
        createData({ _data: { children: [{}] }, l: 0 }),
        createElement(),
        createLayout({ displayMode: 'headerBoxes' })
      )

      expect(calls.find((call) => call[0] === 'fillText')).toBeUndefined()
    })

    it('returns empty caption text when an ellipsis does not fit', () => {
      const { calls, ctx } = createCtx()
      const options = createOptions({
        captions: {
          ...createOptions().captions,
          formatter: 'caption',
        },
      })

      drawText(
        ctx,
        createRect({ w: 20 }),
        options,
        createData({ _data: { children: [{}] }, g: 'group', l: 0 }),
        createElement(),
        createLayout({ displayMode: 'headerBoxes' })
      )

      expect(calls).toContainEqual(expect.arrayContaining(['fillText', '']))
    })
  })

  describe('textAlign', () => {
    // The mock context measures 10px per character, so a 4-character line is
    // 40 wide inside a 100 wide rect with padding 3.
    const drawLines = (align: LabelAlign, textAlign?: LabelAlign) => {
      const { calls, ctx } = createCtx()
      const options = createOptions({
        labels: {
          ...createOptions().labels,
          align,
          formatter: () => ['abcd', 'ef'],
          textAlign,
        },
      })
      drawText(
        ctx,
        createRect(),
        options,
        createData({ _data: {}, isLeaf: true }),
        createElement(),
        createLayout()
      )
      return calls.filter((call) => call[0] === 'fillText').map((call) => call[2])
    }

    it('follows align when it is not set, which is the v4 behaviour', () => {
      expect(drawLines('left', undefined)).toEqual([3, 3])
      expect(drawLines('center', undefined)).toEqual([50, 50])
      expect(drawLines('right', undefined)).toEqual([97, 97])
    })

    it('places the lines inside the block, not inside the rect', () => {
      // Block is 40 wide. Left-aligned it starts at 3, so a right-aligned line
      // inside it ends at 43 rather than at the rect's own right edge.
      expect(drawLines('left', 'right')).toEqual([43, 43])
      expect(drawLines('left', 'center')).toEqual([23, 23])
      // Right-aligned block ends at 97, so it starts at 57.
      expect(drawLines('right', 'left')).toEqual([57, 57])
      expect(drawLines('right', 'center')).toEqual([77, 77])
      // Centred block spans 30..70.
      expect(drawLines('center', 'left')).toEqual([30, 30])
      expect(drawLines('center', 'right')).toEqual([70, 70])
    })
  })

  describe('wrap and ellipsis', () => {
    // The mock context measures 10px per character. A 100 wide rect with
    // padding 3 leaves 94, so nine characters fit on a line.
    const drawn = (labelOptions: Record<string, unknown>, rect: Partial<DrawRect> = {}) => {
      const { calls, ctx } = createCtx()
      const options = createOptions({
        labels: { ...createOptions().labels, display: true, ...labelOptions },
      })
      drawText(
        ctx,
        createRect(rect),
        options,
        createData({ _data: {}, isLeaf: true }),
        createElement(),
        createLayout()
      )
      return calls.filter((call) => call[0] === 'fillText').map((call) => call[1])
    }

    it('does not wrap unless asked', () => {
      expect(drawn({ formatter: () => 'aaa bbb ccc ddd' })).toEqual(['aaa bbb ccc ddd'])
    })

    it('wraps greedily on spaces', () => {
      expect(drawn({ formatter: () => 'aaa bbb ccc ddd', wrap: true })).toEqual([
        'aaa bbb',
        'ccc ddd',
      ])
    })

    it('breaks a word that is wider than the line', () => {
      expect(drawn({ formatter: () => 'aaaaaaaaaaaaa', wrap: true })).toEqual(['aaaaaaaaa', 'aaaa'])
    })

    it('honours newlines in a string, which canvas cannot draw', () => {
      expect(drawn({ formatter: () => 'one\ntwo' })).toEqual(['one', 'two'])
    })

    it('keeps the lines that fit and marks the cut with an ellipsis', () => {
      const lines = drawn(
        { formatter: () => ['one', 'two', 'three', 'four'], overflow: 'ellipsis' },
        { h: 40 }
      )

      expect(lines.length).toBeLessThan(4)
      expect(lines.at(-1)).toContain('...')
    })

    it('truncates a line that is too wide for the box', () => {
      expect(drawn({ formatter: () => 'far too long to fit', overflow: 'ellipsis' })).toEqual([
        'far to...',
      ])
    })

    it('re-wraps once at the smaller size when fitting', () => {
      const withoutFit = drawn({ formatter: () => 'aaa bbb ccc ddd', wrap: true })
      const withFit = drawn(
        {
          formatter: () => 'aaa bbb ccc ddd',
          overflow: 'fit',
          wrap: true,
        },
        { h: 20 }
      )

      expect(withFit.length).toBeLessThan(withoutFit.length)
    })
  })
})

import type { PDFDocumentProxy } from "pdfjs-dist"

/** Reads the text back out of a finished PDF, one string per page, in the order it is stored. */
export async function readPdfText(doc: PDFDocumentProxy): Promise<string[]> {
  const pages: string[] = []
  for (let n = 1; n <= doc.numPages; n++) {
    const { items } = await (await doc.getPage(n)).getTextContent()
    let out = "", y: number | null = null, right = 0
    for (const i of items) {
      if (!("str" in i) || !i.str) continue
      const nextY = i.transform[5]
      if (y !== null && Math.abs(nextY - y) > 3) out = out.trimEnd() + "\n"
      // Two runs on one line are separate words when there is visible space between them
      else if (y !== null && i.transform[4] - right > 1.5 && !/\s$/.test(out) && !/^\s/.test(i.str)) out += " "
      out += i.str
      y = nextY
      right = i.transform[4] + i.width
    }
    pages.push(out.trim())
  }
  return pages
}

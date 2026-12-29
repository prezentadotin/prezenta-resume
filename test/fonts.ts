import { createRequire } from "node:module"
import { dirname, join } from "node:path"
import { registerFonts } from "../src/pdf"

const require = createRequire(import.meta.url)
const dir = (p: string) => dirname(require.resolve(`@expo-google-fonts/${p}/package.json`))

export function loadTestFonts() {
  const inter = dir("inter"), serif = dir("source-serif-4"), plex = dir("ibm-plex-sans")
  registerFonts({
    "Inter": { regular: join(inter, "400Regular/Inter_400Regular.ttf"), bold: join(inter, "600SemiBold/Inter_600SemiBold.ttf") },
    "Source Serif 4": { regular: join(serif, "400Regular/SourceSerif4_400Regular.ttf"), bold: join(serif, "600SemiBold/SourceSerif4_600SemiBold.ttf") },
    "IBM Plex Sans": { regular: join(plex, "400Regular/IBMPlexSans_400Regular.ttf"), bold: join(plex, "600SemiBold/IBMPlexSans_600SemiBold.ttf") },
  })
}

import interRegular from "@expo-google-fonts/inter/400Regular/Inter_400Regular.ttf?url"
import interBold from "@expo-google-fonts/inter/600SemiBold/Inter_600SemiBold.ttf?url"
import plexRegular from "@expo-google-fonts/ibm-plex-sans/400Regular/IBMPlexSans_400Regular.ttf?url"
import plexBold from "@expo-google-fonts/ibm-plex-sans/600SemiBold/IBMPlexSans_600SemiBold.ttf?url"
import serifRegular from "@expo-google-fonts/source-serif-4/400Regular/SourceSerif4_400Regular.ttf?url"
import serifBold from "@expo-google-fonts/source-serif-4/600SemiBold/SourceSerif4_600SemiBold.ttf?url"
import { GlobalWorkerOptions, getDocument } from "pdfjs-dist"
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url"
import { registerFonts } from "./pdf"

// Loaded on demand: makes PDFs, and opens them again for the preview.

GlobalWorkerOptions.workerSrc = workerUrl
registerFonts({
  "Inter": { regular: interRegular, bold: interBold },
  "Source Serif 4": { regular: serifRegular, bold: serifBold },
  "IBM Plex Sans": { regular: plexRegular, bold: plexBold },
})

export { renderPdf } from "./pdf"
export const openPdf = async (blob: Blob) => getDocument({ data: new Uint8Array(await blob.arrayBuffer()) }).promise

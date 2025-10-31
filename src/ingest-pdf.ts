import fs from "fs";
import path from "path";
import crypto from "crypto";
import { pdf } from "pdf-parse";
import { Document } from "@langchain/core/documents";
import { RecursiveCharacterTextSplitter } from "langchain/text_splitter";
import { Chroma } from "@langchain/community/vectorstores/chroma";
import { OpenAIEmbeddings } from "@langchain/openai";
import { ChromaClient } from "chromadb";
import {
  CHROMA_CLIENT_PARMS,
  COLLECTION_NAME,
  EMBEDDING_MODEL,
  LLAMABARN_API_BASE,
} from "./config";

function calculateChecksum(filePath: string): string {
  const buffer = fs.readFileSync(filePath);
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

async function loadPDF(filePath: string): Promise<string | null> {
  try {
    const buffer = fs.readFileSync(filePath);
    const data = await pdf(buffer);

    if (!data || !data.text || data.text.trim().length === 0) {
      console.debug(`⚠️  PDF ist leer oder enthält keinen Text: ${path.basename(filePath)}`);
      return null;
    }

    return data.text;
  } catch (error) {
    console.debug(`⚠️  Fehler beim Lesen der PDF: ${path.basename(filePath)} - ${error instanceof Error ? error.message : String(error)}`);
    return null;
  }
}

function getAllPDFs(inputPath: string): string[] {
  const stats = fs.statSync(inputPath);

  if (stats.isFile()) {
    if (path.extname(inputPath).toLowerCase() === '.pdf') {
      return [inputPath];
    } else {
      throw new Error(`File ${inputPath} is not a PDF`);
    }
  } else if (stats.isDirectory()) {
    const files = fs.readdirSync(inputPath);
    return files
      .filter(file => path.extname(file).toLowerCase() === '.pdf')
      .map(file => path.join(inputPath, file));
  } else {
    throw new Error(`Path ${inputPath} is neither a file nor a directory`);
  }
}

async function run() {
  const inputPath = process.argv[2];
  const collectionName = process.argv[3] || COLLECTION_NAME;

  if (!inputPath) {
    console.error(
      "⚠️ Bitte gib einen PDF-Pfad oder Verzeichnis an, z. B.:\n   pnpm run ingest:pdf ./docs/meinfile.pdf\n   pnpm run ingest:pdf ./docs\n   pnpm run ingest:pdf ./docs my-collection"
    );
    process.exit(1);
  }

  // Get all PDF files
  const pdfFiles = getAllPDFs(inputPath);

  if (pdfFiles.length === 0) {
    console.error("⚠️ Keine PDF-Dateien gefunden");
    process.exit(1);
  }

  console.debug(`📁 Gefundene PDFs: ${pdfFiles.length}`);

  // === 1) Connect to ChromaDB and check existing collection ===
  const embeddings = new OpenAIEmbeddings({
    configuration: {
      baseURL: LLAMABARN_API_BASE,
      apiKey: "not-needed",
    },
    model: EMBEDDING_MODEL,
  });

  const chromaClient = new ChromaClient(CHROMA_CLIENT_PARMS);
  let existingCollection;
  try {
    existingCollection = await chromaClient.getCollection({ name: collectionName });
  } catch (error) {
    // Collection doesn't exist yet, will be created later
    existingCollection = null;
  }

  // === 2) Split in Chunks ===
  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: 1000,
    chunkOverlap: 100,
  });

  let successfulPDFs = 0;
  let skippedPDFs = 0;
  let updatedPDFs = 0;
  let unchangedPDFs = 0;
  let totalChunks = 0;

  // Initialize or get existing vectorstore
  let store: Chroma;
  if (existingCollection) {
    store = await Chroma.fromExistingCollection(embeddings, {
      collectionName,
      clientParams: CHROMA_CLIENT_PARMS,
    });
  } else {
    // Create empty collection on first document
    store = await Chroma.fromDocuments([], embeddings, {
      collectionName,
      clientParams: CHROMA_CLIENT_PARMS,
    });
  }

  // Process each PDF
  for (const pdfPath of pdfFiles) {
    console.debug(`📖 Lese PDF: ${pdfPath}`);
    const text = await loadPDF(pdfPath);

    if (text === null) {
      skippedPDFs++;
      continue;
    }

    try {
      const checksum = calculateChecksum(pdfPath);
      const filename = path.basename(pdfPath);

      // Check if this PDF already exists in the collection
      let shouldProcess = true;
      let idsToDelete: string[] = [];
      if (existingCollection) {
        try {
          const existingDocs = await existingCollection.get({
            where: { title: filename }
          });

          if (existingDocs.ids.length > 0) {
            const existingChecksum = existingDocs.metadatas[0]?.checksum;

            if (existingChecksum === checksum) {
              console.debug(`⏭️  Überspringe ${filename} (bereits vorhanden, unverändert)`);
              unchangedPDFs++;
              shouldProcess = false;
            } else {
              console.debug(`🔄 Aktualisiere ${filename} (Checksum geändert)`);
              // Delete old chunks of this PDF immediately
              idsToDelete = existingDocs.ids;
              await existingCollection.delete({ ids: idsToDelete });
              console.debug(`🗑️  ${idsToDelete.length} alte Chunks gelöscht`);
              updatedPDFs++;
            }
          }
        } catch (error) {
          // Error checking existing docs, proceed with ingestion
          console.debug(`⚠️  Fehler beim Prüfen existierender Dokumente: ${error instanceof Error ? error.message : String(error)}`);
        }
      }

      if (shouldProcess) {
        const metadatas = [{
          title: filename,
          topic: "PDF",
          lang: "de",
          checksum: checksum
        }];
        const docs: Document[] = await splitter.createDocuments([text], metadatas);
        console.debug(`✂️  ${docs.length} Chunks erzeugt aus ${filename}`);

        // Write to ChromaDB immediately
        await store.addDocuments(docs);
        console.debug(`💾 ${docs.length} Chunks in Chroma gespeichert`);

        totalChunks += docs.length;
        if (updatedPDFs === 0 || existingCollection === null) {
          successfulPDFs++;
        }
      }
    } catch (error) {
      console.debug(`⚠️  Fehler beim Verarbeiten: ${path.basename(pdfPath)} - ${error instanceof Error ? error.message : String(error)}`);
      skippedPDFs++;
    }
  }

  // === 3) Summary ===
  if (totalChunks > 0) {
    console.debug(`✅ Gesamt: ${totalChunks} Chunks aus ${successfulPDFs} neuen, ${updatedPDFs} aktualisierten PDF(s) in Chroma gespeichert (Collection: ${collectionName})`);
  }

  if (unchangedPDFs > 0) {
    console.debug(`✅ ${unchangedPDFs} PDF(s) bereits aktuell`);
  }

  if (totalChunks === 0 && unchangedPDFs === 0) {
    console.error("❌ Keine gültigen PDFs verarbeitet. Nichts zu speichern.");
    process.exit(1);
  }
}

run().catch((e) => {
  console.error("❌ Fehler beim PDF-Ingest:", e);
  process.exit(1);
});

import { ChromaClient } from "chromadb";
import { CHROMA_CLIENT_PARMS } from "./config";

// Initialize ChromaDB client
const client = new ChromaClient({
  path: `http://${CHROMA_CLIENT_PARMS.host}:${CHROMA_CLIENT_PARMS.port}`,
});

// Parse command-line arguments
const args = process.argv.slice(2);
const command = args[0];

async function listCollections() {
  try {
    const collections = await client.listCollections();

    if (collections.length === 0) {
      console.debug("📦 Keine Collections gefunden");
      return;
    }

    console.debug(`📦 ${collections.length} Collection(s) gefunden:\n`);
    for (const collection of collections) {
      const count = await collection.count();
      console.debug(`  • ${collection.name} (${count} Dokumente)`);
    }
  } catch (error) {
    console.error("❌ Fehler beim Auflisten der Collections:", error);
    process.exit(1);
  }
}

async function deleteCollection(collectionName: string) {
  try {
    await client.deleteCollection({ name: collectionName });
    console.debug(`✅ Collection "${collectionName}" wurde gelöscht`);
  } catch (error) {
    console.error(`❌ Fehler beim Löschen der Collection "${collectionName}":`, error);
    process.exit(1);
  }
}

async function main() {
  if (!command || command === "list") {
    await listCollections();
  } else if (command === "delete") {
    const collectionName = args[1];

    if (!collectionName) {
      console.error("❌ Bitte gib einen Collection-Namen an, z. B.:\n   pnpm run collections delete demo-pdf");
      process.exit(1);
    }

    await deleteCollection(collectionName);
  } else {
    console.error(`❌ Unbekannter Befehl: ${command}\n`);
    console.debug("Verfügbare Befehle:");
    console.debug("  pnpm run collections list         - Alle Collections auflisten");
    console.debug("  pnpm run collections delete <name> - Collection löschen");
    process.exit(1);
  }
}

main();

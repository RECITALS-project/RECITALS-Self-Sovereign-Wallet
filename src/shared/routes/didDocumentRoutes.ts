import { Request, Response } from "express";
import { dbConnection } from "../../db/index.js";
import { DidDocument } from "../../db/entities/DidDocument.js";

export async function createDidDocument(req: Request, res: Response): Promise<void> {
  try {
    const {
      alsoKnownAs,
      controller,
      verificationMethod,
      authentication,
      assertionMethod,
      keyAgreement,
      capabilityInvocation,
      capabilityDelegation,
      service
    } = req.body;

    const didDocumentRepo = dbConnection.getRepository(DidDocument);

    const doc = new DidDocument();
    doc.alsoKnownAs = alsoKnownAs ?? {};
    doc.controller = controller ?? {};
    doc.verificationMethod = verificationMethod ?? {};
    doc.authentication = authentication ?? {};
    doc.assertionMethod = assertionMethod ?? {};
    doc.keyAgreement = keyAgreement ?? {};
    doc.capabilityInvocation = capabilityInvocation ?? {};
    doc.capabilityDelegation = capabilityDelegation ?? {};
    doc.service = service ?? {};

    await didDocumentRepo.save(doc);

    res.status(201).json(doc);
  } catch (err) {
    console.error("Failed to create DidDocument:", err);
    res.status(500).json({ error: "Failed to create DidDocument" });
  }
}

export async function getDidDocument(req: Request<{ id: string }>, res: Response): Promise<void> {
  try {
    const didDocumentRepo = dbConnection.getRepository(DidDocument);

    const id = Number(req.params.id);
    if (isNaN(id)) {
      res.status(400).json({ error: "Invalid DidDocument ID provided." });
      return;
    }

    const doc = await didDocumentRepo.findOne({
      where: { id },
      relations: ["didDidDocument"],
    });

    if (!doc) {
      res.status(404).json({ error: `DidDocument with ID ${id} not found.` });
      return;
    }

    res.status(200).json(doc);
  } catch (err) {
    console.error("Error fetching DidDocument:", err);
    res.status(500).json({ error: "Failed to fetch DidDocument" });
  }
}

export async function getAllDidDocuments(req: Request, res: Response): Promise<void> {
  try {
    const didDocumentRepo = dbConnection.getRepository(DidDocument);

    const docs = await didDocumentRepo.find({
      relations: ["didDidDocument"],
    });

    res.status(200).json(docs);
  } catch (err) {
    console.error("Failed to fetch DidDocuments:", err);
    res.status(500).json({ error: "Failed to fetch DidDocuments" });
  }
}

export async function updateDidDocument(req: Request<{ id: string }>, res: Response): Promise<void> {
  try {
    const didDocumentRepo = dbConnection.getRepository(DidDocument);
    const id = Number(req.params.id);

    if (isNaN(id)) {
      res.status(400).json({ error: "Invalid DidDocument ID provided." });
      return;
    }

    const doc = await didDocumentRepo.findOneBy({ id });

    if (!doc) {
      res.status(404).json({ error: `DidDocument with ID ${id} not found.` });
      return;
    }

    const fields = [
      "alsoKnownAs",
      "controller",
      "verificationMethod",
      "authentication",
      "assertionMethod",
      "keyAgreement",
      "capabilityInvocation",
      "capabilityDelegation",
      "service",
    ];

    for (const f of fields) {
      if (req.body[f] !== undefined) {
        (doc as any)[f] = req.body[f];
      }
    }

    const updated = await didDocumentRepo.save(doc);

    res.status(200).json(updated);
  } catch (err) {
    console.error("Failed to update DidDocument:", err);
    res.status(500).json({ error: "Failed to update DidDocument" });
  }
}

export async function deleteDidDocument(req: Request<{ id: string }>, res: Response): Promise<void> {
  try {
    const didDocumentRepo = dbConnection.getRepository(DidDocument);

    const id = Number(req.params.id);
    if (isNaN(id)) {
      res.status(400).json({ error: "Invalid DidDocument ID provided." });
      return;
    }

    const doc = await didDocumentRepo.findOneBy({ id });

    if (!doc) {
      res.status(404).json({ error: `DidDocument with ID ${id} not found.` });
      return;
    }

    await didDocumentRepo.remove(doc);

    res.status(204).json();
  } catch (err) {
    console.error("Error deleting DidDocument:", err);
    res.status(500).json({ error: "Failed to delete DidDocument" });
  }
}



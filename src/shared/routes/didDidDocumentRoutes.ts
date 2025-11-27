import { Request, Response } from "express";
import { dbConnection } from "../../db/index.js";
import { DidDidDocument } from "../../db/entities/DidDidDocument.js";
import { Did } from "../../db/entities/Did.js";
import { DidDocument } from "../../db/entities/DidDocument.js";

export async function createDidDidDocument(req: Request, res: Response): Promise<void> {
  try {
    const { did_id, did_document_id } = req.body;

    if (!did_id || !did_document_id) {
      res.status(400).json({ error: "did_id and did_document_id are required." });
      return;
    }

    const didRepo = dbConnection.getRepository(Did);
    const didDocumentRepo = dbConnection.getRepository(DidDocument);
    const joinRepo = dbConnection.getRepository(DidDidDocument);

    const did = await didRepo.findOneBy({ id: Number(did_id) });
    if (!did) {
      res.status(404).json({ error: `Did with ID ${did_id} not found.` });
      return;
    }

    const didDocument = await didDocumentRepo.findOneBy({ id: Number(did_document_id) });
    if (!didDocument) {
      res.status(404).json({ error: `DidDocument with ID ${did_document_id} not found.` });
      return;
    }

    const link = new DidDidDocument();
    link.did = did;
    link.didDocuments = didDocument;

    await joinRepo.save(link);

    res.status(201).json(link);
  } catch (err) {
    console.error("Failed to create DidDidDocument:", err);
    res.status(500).json({ error: "Failed to create DidDidDocument." });
  }
}

export async function getDidDidDocument(req: Request<{ id: string }>, res: Response): Promise<void> {
  try {
    const joinRepo = dbConnection.getRepository(DidDidDocument);
    const id = Number(req.params.id);

    if (isNaN(id)) {
      res.status(400).json({ error: "Invalid DidDidDocument ID provided." });
      return;
    }

    const link = await joinRepo.findOne({
      where: { id },
      relations: ["did", "didDocuments"],
    });

    if (!link) {
      res.status(404).json({ error: `DidDidDocument with ID ${id} not found.` });
      return;
    }

    res.status(200).json(link);
  } catch (err) {
    console.error("Error fetching DidDidDocument:", err);
    res.status(500).json({ error: "Failed to fetch DidDidDocument." });
  }
}

export async function getAllDidDidDocuments(req: Request, res: Response): Promise<void> {
  try {
    const joinRepo = dbConnection.getRepository(DidDidDocument);

    const links = await joinRepo.find({
      relations: ["did", "didDocuments"],
    });

    res.status(200).json(links);
  } catch (err) {
    console.error("Failed to fetch DidDidDocuments:", err);
    res.status(500).json({ error: "Failed to fetch DidDidDocuments." });
  }
}

export async function updateDidDidDocument(req: Request<{ id: string }>, res: Response): Promise<void> {
  try {
    const joinRepo = dbConnection.getRepository(DidDidDocument);
    const didRepo = dbConnection.getRepository(Did);
    const didDocumentRepo = dbConnection.getRepository(DidDocument);

    const id = Number(req.params.id);
    if (isNaN(id)) {
      res.status(400).json({ error: "Invalid DidDidDocument ID provided." });
      return;
    }

    const link = await joinRepo.findOne({
      where: { id },
      relations: ["did", "didDocuments"],
    });

    if (!link) {
      res.status(404).json({ error: `DidDidDocument with ID ${id} not found.` });
      return;
    }

    const { did_id, did_document_id } = req.body;

    if (did_id) {
      const did = await didRepo.findOneBy({ id: Number(did_id) });
      if (!did) {
        res.status(404).json({ error: `Did with ID ${did_id} not found.` });
        return;
      }
      link.did = did;
    }

    if (did_document_id) {
      const didDocument = await didDocumentRepo.findOneBy({ id: Number(did_document_id) });
      if (!didDocument) {
        res.status(404).json({ error: `DidDocument with ID ${did_document_id} not found.` });
        return;
      }
      link.didDocuments = didDocument;
    }

    const updated = await joinRepo.save(link);

    res.status(200).json(updated);
  } catch (err) {
    console.error("Failed to update DidDidDocument:", err);
    res.status(500).json({ error: "Failed to update DidDidDocument." });
  }
}

export async function deleteDidDidDocument(req: Request<{ id: string }>, res: Response): Promise<void> {
  try {
    const joinRepo = dbConnection.getRepository(DidDidDocument);
    const id = Number(req.params.id);

    if (isNaN(id)) {
      res.status(400).json({ error: "Invalid DidDidDocument ID provided." });
      return;
    }

    const link = await joinRepo.findOneBy({ id });

    if (!link) {
      res.status(404).json({ error: `DidDidDocument with ID ${id} not found.` });
      return;
    }

    await joinRepo.remove(link);

    res.status(204).json();
  } catch (err) {
    console.error("Error deleting DidDidDocument:", err);
    res.status(500).json({ error: "Failed to delete DidDidDocument." });
  }
}

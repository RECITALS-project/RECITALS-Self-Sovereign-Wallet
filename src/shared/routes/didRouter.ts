/**
 * Shared DID routes router
 * Consolidates all DID-related routes to avoid duplication across services
 */
import { Router } from 'express'
import {
  createDid,
  getDid,
  getDidByValue,
  getAllDids,
  resolveDid,
  updateDid,
  deleteDid,
} from './didRoutes.js'

export function createDidRouter(): Router {
  const router = Router()

  // Create DID
  router.post('/dids', createDid)

  // Get all DIDs
  router.get('/dids', getAllDids)

  // Resolve DID (by DID string)
  router.get('/dids/resolve/:id', resolveDid)

  // Get DID by value (DID string) - must come before /dids/:id
  router.get('/dids/:didValue', getDidByValue)

  // Get DID by ID (numeric) - using /dids/id/:id to avoid conflict
  router.get('/dids/id/:id', getDid)

  // Update DID
  router.patch('/dids/:id', updateDid)

  // Delete/Deactivate DID
  router.delete('/dids/:id', deleteDid)

  return router
}


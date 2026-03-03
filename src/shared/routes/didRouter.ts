/**
 * Shared DID routes router
 * Consolidates all DID-related routes to avoid duplication across services
 */
import { Router } from 'express'
import {
  createDid,
  createDidFromPublicKey,
  getDid,
  getDidByValue,
  getAllDids,
  resolveDid,
  updateDid,
  deleteDid,
} from './didRoutes.js'

export function createDidRouter(): Router {
  const router = Router()

  // Create DID with server-managed key
  router.post('/dids', createDid)

  // Create DID from client-managed public JWK (device-held key)
  router.post('/dids/from-public-key', createDidFromPublicKey)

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


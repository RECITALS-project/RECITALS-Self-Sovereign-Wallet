import { Request, Response } from 'express'
import { randomBytes, randomUUID } from 'crypto'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import { ChallengeService } from '../services/challengeService.js'

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export async function requestPresentationRoute(req: Request, res: Response): Promise<void> {
  try {
    const { policyName } = req.body

    if (!policyName) {
      res.status(400).json({ error: 'policyName is required' })
      return
    }

    // ✅ LOAD DIF PRESENTATION EXCHANGE DEFINITIONS
    // In Docker we often execute from `dist/`, but the JSON file lives under `src/`.
    const presentationDefinitionsCandidates = [
      path.join(__dirname, '../config/presentation-definitions.json'), // when running from src
      path.resolve(__dirname, '../../../../src/verifier/config/presentation-definitions.json'), // when running from dist
    ]

    const presentationDefinitionsPath =
      presentationDefinitionsCandidates.find((p) => fs.existsSync(p)) ?? presentationDefinitionsCandidates[0]

    if (!fs.existsSync(presentationDefinitionsPath)) {
      res.status(500).json({
        error: 'Presentation definitions file not found',
        path: presentationDefinitionsPath,
      })
      return
    }

    const presentationDefs = JSON.parse(
      fs.readFileSync(presentationDefinitionsPath, 'utf8')
    )

    // Map policy names to DIF PE definition IDs
    const policyToPdMap: Record<string, string> = {
      'medicalLicensure': 'medical-licensure-pd',
      'ageVerification': 'age-verification-pd'
    }

    const pdId = policyToPdMap[policyName]
    if (!pdId) {
      res.status(404).json({
        error: `Policy '${policyName}' not found`,
        availablePolicies: Object.keys(policyToPdMap)
      })
      return
    }

    const presentationDefinition = presentationDefs.presentation_definitions[pdId]
    if (!presentationDefinition) {
      res.status(500).json({
        error: `Presentation definition '${pdId}' not found`
      })
      return
    }

    // Generate challenge for replay attack prevention
    const challenge = randomBytes(32).toString('hex')
    const domain = 'verifier.recitals.local'
    const requestId = randomUUID()

    // ✅ SAVE CHALLENGE WITH DIF PE DEFINITION
    try {
      await ChallengeService.createChallenge(
        requestId,
        challenge,
        domain,
        policyName,
        presentationDefinition,
        10 // 10 minute expiration
      )
      console.log('✅ Challenge created with DIF PE format')
    } catch (dbError) {
      console.error('❌ Failed to save challenge:', dbError)
      res.status(500).json({ error: 'Failed to create challenge' })
      return
    }

    // ✅ RETURN DIF PRESENTATION EXCHANGE V2.0 COMPLIANT RESPONSE
    res.status(200).json({
      // W3C VP Request Core
      challenge,
      domain,
      // DIF Presentation Exchange v2.0
      presentation_definition: presentationDefinition,
      // Metadata
      requestId,
      version: '2.0.0',
      format: 'dif-pe-v2'
    })

  } catch (err) {
    console.error('❌ Error generating presentation request:', err)
    res.status(500).json({ error: 'Failed to create presentation request' })
  }
}

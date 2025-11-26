import { dbConnection } from '../../db/index.js'
import { PresentationChallenge } from '../../db/entities/PresentationChallenge.js'
import { LessThan } from 'typeorm'

export class ChallengeService {
  static async createChallenge(
    requestId: string,
    challenge: string,
    domain: string,
    policyName: string,
    query: any,
    expirationMinutes: number = 10
  ) {
    const repo = dbConnection.getRepository(PresentationChallenge)
    const expiresAt = new Date(Date.now() + expirationMinutes * 60 * 1000)
    return await repo.save({
      requestId,
      challenge,
      domain,
      policyName,
      query,
      used: false,
      expires_at: expiresAt
    })
  }

  static async validateChallenge(challenge: string, domain: string): Promise<boolean> {
    const repo = dbConnection.getRepository(PresentationChallenge)
    const record = await repo.findOne({
      where: { challenge, domain, used: false }
    })

    if (!record) return false
    if (new Date() > record.expires_at) return false

    // Mark as used (one-time use)
    record.used = true
    await repo.save(record)
    return true
  }

  static async getChallenge(challenge: string): Promise<PresentationChallenge | null> {
    const repo = dbConnection.getRepository(PresentationChallenge)
    return await repo.findOne({ where: { challenge } })
  }

  // 👇 REMOVE "export" FROM THIS LINE
  static async cleanupExpiredChallenges() {
    const repo = dbConnection.getRepository(PresentationChallenge)
    const result = await repo.delete({
      expires_at: LessThan(new Date())
    })
    console.log(`Cleaned up ${result.affected} expired challenges`)
  }
}

// Optional: Auto-cleanup every 15 minutes
setInterval(ChallengeService.cleanupExpiredChallenges, 15 * 60 * 1000)

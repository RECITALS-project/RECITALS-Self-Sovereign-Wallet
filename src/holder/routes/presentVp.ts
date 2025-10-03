import { Request, Response } from 'express'
import { SignJWT } from 'jose'
import { dbConnection } from '../../db'
import { VerifiableCredential } from '../../db/entities/VerifiableCredential'
import { Identity } from '../../db/entities/Participant'

export async function presentVcRoute(req: Request, res: Response): Promise<void> {
  try {
    const { nonce, domain, type } = req.body

    const identityRepo = dbConnection.getRepository(Identity)
    const holder = await identityRepo.findOneBy({ role: 'holder' })

    if (!holder) {
      res.status(500).json({ error: 'Holder DID not found' })
      return
    }

    //Private Key of the holder to sign the VP
    const keyRepo = dbConnection.getRepository(require('../../db/entities/Key').Key);
    const signingKey = await keyRepo.findOneBy({ did: holder.did });
    if (!signingKey) {
      res.status(500).json({ error: 'Holder private key not found' });
      return;
    }
    const holderPrivateJwk = JSON.parse(signingKey.private_jwk);

    //Get the Verifiable Credentials
    const vcRepo = dbConnection.getRepository(VerifiableCredential)
    const vcs = await vcRepo.find(type ? { where: { type } } : {});

    if (!vcs.length) {
      res.status(404).json({ error: 'No credentials to present' });
      return;
    }

    const vp = {
      '@context': ['https://www.w3.org/2018/credentials/v1'],
      type: ['VerifiablePresentation'],
      verifiableCredential: vcs.map(vc => vc.jwt),
      holder: holder.did
    };

    const payload = {
      vp: vp,                 // your VerifiablePresentation object
      nonce,                     // custom challenge, directly in the payload
      domain                     // optional: domain info, if verifier expects it
    };

    const vpJwt = await new SignJWT(payload)
      .setProtectedHeader({ alg: 'ES256', typ: 'JWT' })
      .setIssuer(holder.did)
      .setIssuedAt()
      .setExpirationTime('5m')
      .setAudience(domain)
      .sign(holderPrivateJwk);

    res.status(200).json({ verifiablePresentation: vpJwt  })
  } catch (err) {
    console.error('Error creating presentation:', err)
    res.status(500).json({ error: 'Failed to generate VP' })
  }
}

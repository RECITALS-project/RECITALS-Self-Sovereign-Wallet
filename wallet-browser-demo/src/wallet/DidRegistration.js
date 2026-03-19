/**
 * Browser variant of registerDidFromDeviceKey.
 * Uses the browser-held public JWK from WebCryptoSignerBrowser.
 */
export async function registerDidFromDeviceKey(signer, options) {
    const { participantTitle, keyId, sharedServiceBaseUrl, fetchImpl, controller } = options;
    const publicJwk = await signer.getPublicKeyJwk(keyId);
    const body = {
        participantTitle,
        publicJwk,
    };
    if (controller != null) {
        body.controller = controller;
    }
    const _fetch = fetchImpl ?? fetch;
    const res = await _fetch(`${sharedServiceBaseUrl.replace(/\/$/, '')}/dids/from-public-key`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
    });
    let didRecord;
    try {
        didRecord = await res.json();
    }
    catch {
        didRecord = null;
    }
    if (!res.ok) {
        const message = didRecord && typeof didRecord.error === 'string'
            ? didRecord.error
            : `Failed to register DID (status ${res.status})`;
        throw new Error(message);
    }
    if (!didRecord || typeof didRecord.value !== 'string') {
        throw new Error('Shared service did not return a valid DID record (missing value)');
    }
    return {
        did: didRecord.value,
        rawDidRecord: didRecord,
    };
}

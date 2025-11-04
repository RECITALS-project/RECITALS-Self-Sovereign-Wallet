#!/usr/bin/env python3
import sys
import json
import uuid
from keri.app import habbing

# Persistent KERI habitat name (acts like a wallet)
HBY_NAME = "keri_wallet"
# Alias for the specific DID within that wallet
HAB_NAME = "did"


def generate_keri_did():
    """
    Generate a new unique persistent KERI DID.
    """
    alias = f"did_{uuid.uuid4().hex[:8]}"

    with habbing.openHby(name=HBY_NAME, temp=False) as hby:
        hab = hby.makeHab(name=alias)
        print(json.dumps({"did": f"did:keri:{hab.pre}", "alias": alias, "status": "created"}))


def deactivate_keri_did(did: str):
    """
    Marks a persistent KERI DID as deactivated.
    """
    prefix = did.split(":")[-1]
    with habbing.openHby(name=HBY_NAME, temp=False) as hby:
        hab = hby.habByName(HAB_NAME)
        if not hab:
            raise ValueError(f"No persistent habitat found with alias '{HAB_NAME}'")

        if hab.pre != prefix:
            raise ValueError(f"DID mismatch: expected {hab.pre}, got {prefix}")

        # Mark logically as deactivated (e.g., by deleting or flagging)
        hby.db.habs.rem(hab.name)
        print(json.dumps({"did": did, "status": "deactivated"}))


if __name__ == "__main__":
    if len(sys.argv) == 2 and sys.argv[1] == "generate":
        generate_keri_did()
    elif len(sys.argv) == 3 and sys.argv[1] == "deactivate":
        deactivate_keri_did(str(sys.argv[2]))
    else:
        print("Usage: python keri_utils.py [generate|deactivate <did>]")
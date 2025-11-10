#!/usr/bin/env python3
"""
create_keri_did.py

Creates a KERI keystore, incepts a new identifier (AID) using the KERI CLI (kli)
and prints the resulting did:keri:<PREFIX>.

References:
  - KERI tutorial (KLI Sign & Verify with Heartnet). See the "init" and "incept" steps.
    https://kentbull.com/2023/01/27/keri-tutorial-series-kli-sign-and-verify-with-heartnet/
  - did:keri spec: https://identity.foundation/keri/did_methods/
"""

import subprocess
import tempfile
import json
import os
import sys
import shutil
import time
import re
import uuid

KS_NAME = "ssw_ks"                      # keystore name (will be created under KERI base)
ALIAS = f"alias_{uuid.uuid4()}"         # alias for the incepted AID
BASE_DIR = None                         # if you want to put keystore in a specific base path, set it here


def run_cmd(cmd, timeout=60):
    """Run a shell command and return stdout (decoded). Raise CalledProcessError on non-zero."""
    print(f"> {' '.join(cmd)}")
    res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=timeout, check=False)
    out = res.stdout.decode(errors="replace")
    if res.returncode != 0:
        raise RuntimeError(f"Command failed (rc={res.returncode}): {' '.join(cmd)}\nOutput:\n{out}")
    return out

def main():
    if shutil.which("kli") is None:
        print("ERROR: 'kli' command not found on PATH. Install KERI (pip install keri) or run inside the KERI docker image.")
        sys.exit(2)

    # short helper: get a salt using kli salt
    try:
        salt_out = run_cmd(["kli", "salt"], timeout=20)
        salt = salt_out.strip().splitlines()[-1].strip()
        print(f"Using salt from 'kli salt': {salt}")
    except Exception as e:
        # fallback: generate a short random salt (tutorial prefers kli salt)
        import secrets, base64
        salt = base64.urlsafe_b64encode(secrets.token_bytes(9)).decode("ascii").rstrip("=")
        print(f"Warning: failed to run 'kli salt', using generated salt: {salt}")

    # Build optional base config file (keystore config) - minimal
    ks_config = {
        # minimal sample timestamp if kli requires; tutorial often passes config-file for OOBI urls
        "dt": time.strftime("%Y-%m-%dT%H:%M:%S.%f", time.gmtime())
    }

    # write config to a temp file (kli accepts --config-file <path>.json)
    config_filename = "config_tmp.json"
    config_path = os.path.join(os.getcwd(), config_filename)
    with open(config_path, "w") as tf:
        json.dump(ks_config, tf)

    try:
        # init keystore
        # Note: --nopasscode used to avoid interactive passcode prompt
        init_cmd = ["kli", "init", "--name", KS_NAME, "--nopasscode", "--salt", salt, "--config-file", config_filename]
        if BASE_DIR:
            init_cmd += ["--base", BASE_DIR]
        out = run_cmd(init_cmd, timeout=120)
        print("kli init output:\n", out)

        # run incept - this will normally wait for witness receipts if witnesses were configured.
        aid_incept_cfg = {
            "isith": "1",          # signing threshold
            "nsith": "1",          # next key threshold
            "toad": 0,             # witness threshold (0 = none)
            "wits": [],            # no witnesses
            "icount": 1,           # number of initial keys
            "ncount": 1,           # number of next keys
            "transferable": True,  # make the AID transferable (like a normal DID)
        }


        with tempfile.NamedTemporaryFile("w", delete=False, suffix=".json") as tf2:
            json.dump(aid_incept_cfg, tf2, indent=2)
            inv_file = tf2.name

        # run incept
        incept_cmd = ["kli", "incept", "--name", KS_NAME, "--alias", ALIAS, "-f", inv_file]
        out = run_cmd(incept_cmd, timeout=180)
        print("kli incept output:\n", out)

        # parse prefix from output. The tutorial shows a line "Prefix  <BASE64PREFIX>".
        # We'll search for 'Prefix' or for a base64-looking token on its own line.
        prefix = None
        for line in out.splitlines():
            line = line.strip()
            m = re.match(r"Prefix\s+([A-Za-z0-9\-_]+)", line)
            if m:
                prefix = m.group(1)
                break

        # fallback: try to find a long keri-style prefix token in the output
        if not prefix:
            candidate = None
            for line in out.splitlines():
                tok = line.strip()
                if len(tok) > 20 and re.match(r"^[A-Za-z0-9\-_]+$", tok):
                    candidate = tok
                    break
            prefix = candidate

        if not prefix:
            print("WARNING: Could not parse prefix from 'kli incept' output. Here is the output to help debugging:")
            print(out)
            sys.exit(3)

        did = f"did:keri:{prefix}"
        print("\n=== DID CREATED ===")
        print(did)
        print("\nFor a DID to be fully validated by witnesses, run `kli witness demo` (or run the tutorial's Docker flow) before incepting" \
        "so the incept will collect receipts. See the KERI tutorial for the full demo workflow.")
        return 0

    finally:
        # cleanup temp files
        try:
            os.remove(config_path)
        except Exception:
            pass
        try:
            os.remove(inv_file)
        except Exception:
            pass

if __name__ == "__main__":
    sys.exit(main())


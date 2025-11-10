# Create a DID using the KERI method.

Execute script:
```python 
python3 create_keri_did.py
```

Recreate a clean keystore:
```bash
rm -rf ~/.keri/ks/<KS_NAME> ~/.keri/db/<KS_NAME> ~/.keri/reg/<KS_NAME>
```

List all the AIDS (from which the DID is created):
```bash
kli list --name <KS_NAME>
```

The value `<KS_NAME>` is defined inside the `create_keri_did.py` script.


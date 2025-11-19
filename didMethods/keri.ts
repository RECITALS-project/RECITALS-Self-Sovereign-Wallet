// create-keri-did.ts

import { randomPasscode, ready, SignifyClient, Tier } from "signify-ts/dist/index.js";

async function main() {
  // 1. initialize
  await ready();

  // 2. generate a passcode for the client ("bran")
  const passcode = randomPasscode();

  // 3. define KERIA URLs
  const keriaConnectUrl = process.env.KERIA_CONNECT_URL ?? "http://127.0.0.1:3901";
  const keriaBootUrl = process.env.KERIA_BOOT_URL ?? "http://127.0.0.1:3903";

  // 4. create the Signify client
  const client = new SignifyClient(keriaConnectUrl, passcode, Tier.low, keriaBootUrl);

  // 5. boot the client (initialize the cloud agent)
  await client.boot();

  // 6. connect to the agent
  await client.connect();

  // 7. create a new identifier (AID)
  const aidName = "myAID";
  const createResult = await client.identifiers().create(aidName, {});

  // 8. Log the result
  console.log("Create result:", createResult);

  // 9. Optionally, fetch the identifier state via get()
  const habState = await client.identifiers().get(aidName);
  console.log("Hab (identifier) state:", habState);

  // 10. Extract the prefix (which is the KERI identifier)
  //    The prefix is in the `serder.ked.i` field or similar
  const prefix = (createResult as any)?.serder?.ked?.i 
    ?? (habState as any)?.serder?.ked?.i;

  if (!prefix) {
    throw new Error("Could not extract KERI prefix from result");
  }

  // 11. Form the DID: according to did:keri method, DID is `did:keri:<prefix>`
  const did = `did:keri:${prefix}`;
  console.log("🆔 Your new DID is:", did);

  // 12. (Optional) Give the cloud agent an "end role" on this AID, so it can serve as an agent.
  if ((client as any).agent?.pre) {
    await client.identifiers().addEndRole(aidName, "agent", (client as any).agent.pre);
    console.log("Added agent end role to cloud agent for this AID");
  }
}

main().catch((err) => {
  console.error("Error creating DID:", err);
  process.exit(1);
});

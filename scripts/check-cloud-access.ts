import { cloud } from "../src/cloud/client";
import { emptyData } from "../src/model";
for (const [name, request] of [
  ["read RPC", () => cloud.rpc("read_academy")],
  [
    "write RPC",
    () =>
      cloud.rpc("write_academy", {
        expected_revision: 0,
        data_payload: emptyData(),
      }),
  ],
  [
    "snapshot table",
    () => cloud.from("academy_cloud_state").select("revision").limit(1),
  ],
  [
    "owner allowlist",
    () => cloud.from("academy_owners").select("user_id").limit(1),
  ],
] as const) {
  const { error } = await request();
  if (!error || error.code !== "42501")
    throw new Error(
      `Anonymous ${name}: expected permission denial; got ${error?.code || "unexpected success"}`,
    );
  console.log(`PASS anonymous access blocked: ${name}`);
}

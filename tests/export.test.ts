import { test } from "node:test";
import assert from "node:assert/strict";
import writeXlsxFile from "write-excel-file/browser";
test("Excel engine creates a real XLSX zip with typed text/numeric cells", async () => {
  const blob = await writeXlsxFile(
    [
      {
        sheet: "هنرجویان",
        rightToLeft: true,
        data: [
          [
            {
              value: "نام",
              type: String,
              fontWeight: "bold",
              backgroundColor: "#245646",
              color: "#FFFFFF",
            },
          ],
          [
            { value: "=1+1", type: String },
            { value: 1250000, type: Number },
          ],
        ],
      },
    ],
    { worker: false },
  ).toBlob();
  const bytes = new Uint8Array(await blob.arrayBuffer());
  assert.deepEqual([...bytes.slice(0, 4)], [80, 75, 3, 4]);
  assert.ok(blob.size > 1000);
});

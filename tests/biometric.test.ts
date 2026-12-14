import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { BiometricGate, BiometricSettings } from "../src/BiometricLock";

test("Android lock starts closed only after explicit opt-in; browser stays usable", () => {
  const originals = new Map<string, PropertyDescriptor | undefined>();
  const mock = (name: string, value: unknown) => {
    originals.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
    Object.defineProperty(globalThis, name, {
      value,
      configurable: true,
      writable: true,
    });
  };
  let preference: string | null = null;
  try {
    mock("isTauri", true);
    mock("navigator", { userAgent: "Android 14" });
    mock("localStorage", { getItem: () => preference });
    const render = () =>
      renderToStaticMarkup(
        createElement(
          BiometricGate,
          null,
          createElement("div", null, "academy-data"),
        ),
      );
    assert.doesNotMatch(render(), /گلاله قفل است/);
    preference = "enabled";
    const locked = render();
    assert.match(locked, /گلاله قفل است/);
    assert.match(locked, /display:none/);
    assert.match(locked, /aria-hidden="true"/);
    assert.match(locked, /رمز دستگاه/);
    Object.defineProperty(globalThis, "isTauri", {
      value: false,
      configurable: true,
    });
    assert.doesNotMatch(render(), /گلاله قفل است/);
    assert.equal(renderToStaticMarkup(createElement(BiometricSettings)), "");
  } finally {
    for (const [name, descriptor] of originals) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else Reflect.deleteProperty(globalThis, name);
    }
  }
});

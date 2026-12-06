/* Smoke-test voor sw.js: laadt de service worker in een vm-sandbox met stubs,
   zodat c8/SonarCloud line-coverage krijgt op sw.js (CACHE_VERSION, APP_SHELL, listeners).
   Run: node tools/test-sw.cjs (of via tools/run-tests.cjs) */
'use strict';
const fs = require("fs");
const path = require("path");
const vm = require("vm");

let fails = 0;
const check = (name, ok) => { console.log((ok ? "PASS" : "FAIL") + " - " + name); if (!ok) fails++; };

const swPath = path.join(__dirname, "..", "sw.js");
const code = fs.readFileSync(swPath, "utf8");
const listeners = {};
const sandbox = {
  self: { addEventListener: (type, fn) => { listeners[type] = fn; }, skipWaiting: () => Promise.resolve() },
  caches: { open: async () => ({ addAll: async () => {} }), keys: async () => [], delete: async () => true },
  fetch: async () => ({ ok: true, clone: () => ({}) }),
  console,
};
vm.runInNewContext(code, sandbox, { filename: swPath });
check("sw.js laadt zonder fout en registreert install/activate/fetch", !!listeners.install && !!listeners.activate && !!listeners.fetch);
check("sw.js CACHE_VERSION = weekmenu-app-v45", /CACHE_VERSION = "weekmenu-app-v45"/.test(code));

console.log(fails ? `\n${fails} FAIL` : "\nALL PASS");
process.exit(fails ? 1 : 0);

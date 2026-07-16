# Upstream policy

Zavod Studio is a fork of [Open CoDesign](https://github.com/OpenCoworkAI/open-codesign), licensed under MIT.

- Upstream remote: `https://github.com/OpenCoworkAI/open-codesign.git`
- Initial upstream revision: `b94d7156bf4aeb2c79892c91dc9934911a4e3741`
- Fork remote: `https://github.com/n3at18/zavod-studio.git`

Keep Zavod-specific code under `apps/desktop/src/main/zavod/` and
`apps/desktop/src/renderer/src/zavod/` whenever an adapter is sufficient. Do not
modify upstream code unless the change is a reusable fix or no extension point
exists. Preserve the upstream MIT license and attribution in every distribution.

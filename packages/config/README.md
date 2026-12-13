# @calverdo/config

Shared settings for all Calverdo projects.

```bash
npm install --save-dev @calverdo/config eslint
```

**ESLint** (`eslint.config.js`)

```js
import { defineConfig, globalIgnores } from 'eslint/config'
import { react } from '@calverdo/config/eslint'

export default defineConfig([globalIgnores(['dist']), ...react])
```

`react` is for React apps with Vite, `node` for servers and scripts.

**Prettier** (`package.json`)

```json
{ "prettier": "@calverdo/config/prettier" }
```

**TypeScript** (`tsconfig.app.json`, `tsconfig.node.json`)

```json
{ "extends": "@calverdo/config/tsconfig/app.json", "include": ["src"] }
```

```json
{ "extends": "@calverdo/config/tsconfig/node.json", "include": ["vite.config.ts"] }
```

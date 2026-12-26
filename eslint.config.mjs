import parser from '@typescript-eslint/parser'
export default [{files:['**/*.{ts,tsx}'],languageOptions:{parser},rules:{'no-unreachable':'error','no-duplicate-case':'error','no-constant-condition':'error','no-dupe-keys':'error','no-debugger':'error','no-empty':'error','no-fallthrough':'error','no-self-assign':'error'}}]

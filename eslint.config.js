import js from "@eslint/js";
import importPlugin from "eslint-plugin-import";
import globals from "globals";

export default [
  {
    ignores: ["node_modules/**"],
  },

  js.configs.recommended,

  importPlugin.flatConfigs.recommended,

  {
    files: ["**/*.js"],

    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: globals.node,
    },

    rules: {
      // Catch broken import paths
      "import/no-unresolved": [
        "error",
        {
          ignore: ["^dotenv/config$"],
        },
      ],

      // Catch invalid named imports
      "import/named": "error",

      // Catch undeclared variables
      "no-undef": "error",

      // Warn on unused variables or imports
      "no-unused-vars": [
        "warn",
        {
          argsIgnorePattern: "^_",
          ignoreRestSiblings: true,
        },
      ],
    },
  },
];

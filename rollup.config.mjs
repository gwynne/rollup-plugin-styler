import { readdirSync } from "node:fs";
import commonjs from "@rollup/plugin-commonjs";
import resolve from "@rollup/plugin-node-resolve";
import replace from "@rollup/plugin-replace";
import terser from "@rollup/plugin-terser";
import typescript from "@rollup/plugin-typescript";
import dts from "rollup-plugin-dts";
import externals from "rollup-plugin-node-externals";
import pkg from "./package.json" with { type: "json" };

const extensions = [".ts", ".mjs", ".js", ".cjs", ".json"];

/** @type {import('rollup').RollupOptions[]} */
const config = [
  // Bundle
  {
    input: "./src/index.ts",
    output: {
      format: "es",
      file: pkg.exports.default,
      exports: "default",
    },
    plugins: [
      externals({ deps: true, devDeps: true }),
      replace({
        preventAssignment: true,
        "process.env.NODE_ENV": JSON.stringify(process.env.NODE_ENV),
      }),
      resolve({ preferBuiltins: true, extensions }),
      commonjs(),
      typescript(),
      terser({ sourceMap: { includeSources: true, url: "inline" }, compress: true, mangle: true, format: { comments: false } }),
    ],
  },
  // Injector
  {
    input: "./runtime/inject-css.js",
    output: { format: "es", file: "./dist/runtime/inject-css.js" },
    plugins: [
      externals({ deps: true }),
      resolve({ preferBuiltins: true }),
      commonjs(),
      terser({ compress: true, mangle: false, format: { comments: false } }),
    ],
  },
  // Declaration
  {
    input: "./src/index.ts",
    output: { format: "es", file: pkg.types },
    plugins: [
      externals({ deps: true }),
      dts({ respectExternal: false }),
      {
        name: "shims",
        banner: readdirSync(`${import.meta.dirname}/src/shims`).map(s => `/// <reference types="./shims/${s.replace(/\.ts$/, "").replace(/\.d$/, "")}" />`).join("\n"),
      },
    ],
  },
];

export default config;

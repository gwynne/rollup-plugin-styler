/* eslint-disable @typescript-eslint/naming-convention */
import fs from "node:fs";
import { beforeAll, test, expect } from "@jest/globals";
import { rollup } from "rollup";
import { litCss } from "../node_modules/rollup-plugin-lit-css/rollup-plugin-lit-css.js";
import type { RawSourceMap } from "source-map-js";
import styles from "../src/index.js";
import { humanlizePath } from "../src/utils/path.js";

import { fixture, validateMany, write } from "./helpers/index.js";

beforeAll(async () => fs.rmSync(fixture("dist"), { recursive: true }));

validateMany("basic", [
  {
    title: "empty",
    input: "empty/index.js",
  },
  {
    title: "simple",
    input: "simple/index.js",
  },
  {
    title: "mode-fail",
    shouldFail: true,
    input: "simple/index.js",
    // eslint-disable-next-line @typescript-eslint/no-explicit-any,@typescript-eslint/no-unsafe-assignment
    options: { mode: "mash" as "inject" },
  },
  {
    title: "use-fail",
    shouldFail: true,
    input: "simple/index.js",
    // eslint-disable-next-line @typescript-eslint/no-explicit-any,@typescript-eslint/no-unsafe-assignment
    options: { use: [false as unknown as string] },
  },
  {
    title: "use-type-fail",
    shouldFail: true,
    input: "simple/index.js",
    // eslint-disable-next-line @typescript-eslint/no-explicit-any,@typescript-eslint/no-unsafe-assignment
    options: { use: false as unknown as string[] },
  },
  {
    title: "parser-fail",
    shouldFail: true,
    input: "simple/index.js",
    options: { parser: "walrus" },
  },
  {
    title: "syntax-fail",
    shouldFail: true,
    input: "simple/index.js",
    options: { syntax: "walrus" },
  },
  {
    title: "stringifier-fail",
    shouldFail: true,
    input: "simple/index.js",
    options: { stringifier: "walrus" },
  },
  {
    title: "plugin-fail",
    shouldFail: true,
    input: "simple/index.js",
    // eslint-disable-next-line @typescript-eslint/no-explicit-any,@typescript-eslint/no-unsafe-assignment
    options: { plugins: ["pulverizer"] },
  },
  {
    title: "plugin-type-fail",
    shouldFail: true,
    input: "simple/index.js",
    // eslint-disable-next-line @typescript-eslint/no-explicit-any,@typescript-eslint/no-unsafe-assignment
    options: { plugins: "pulverizer" as unknown as Record<string, unknown> },
  },
  {
    title: "postcss-config",
    input: "postcss-config/index.js",
  },
  {
    title: "resolvers",
    input: "resolvers/index.js",
    options: {
      mode: "extract",
      alias: { "@": fixture("resolvers/features") },
      url: { publicPath: "/pubpath", hash: false },
    },
    outputOpts: {
      assetFileNames: "[name][extname]",
    },
    files: [
      "assets/bg.png",
      "assets/bg.testing.regex.png",
      "assets/bg1.png",
      "assets/bg1.testing.regex.png",
      "assets/bg2.testing.regex.png",
      "assets/cat-2x.png",
      "assets/cat-print.png",
      "assets/cat.png",
    ],
  },
  {
    title: "resolvers-hash",
    input: "resolvers/index.js",
    options: {
      mode: "extract",
      alias: { "@": fixture("resolvers/features") },
      url: { publicPath: "/pubpath", hash: true },
    },
    outputOpts: {
      assetFileNames: "[name][extname]",
    },
    files: [
      "assets/bg-086af782.png",
      "assets/bg-bd25d3fd.png",
      "assets/bg-cc57d19a.png",
      "assets/bg.testing.regex-353515ad.png",
      "assets/bg.testing.regex-59831cbf.png",
      "assets/bg.testing.regex-e13f1639.png",
      "assets/cat-2x-7a783e8c.png",
      "assets/cat-ef753cf2.png",
      "assets/cat-print-e4d012b8.png",
    ],
  },
  {
    title: "resolvers-url-inline",
    input: "resolvers/index.js",
    options: {
      mode: "extract",
      alias: { "@": fixture("resolvers/features") },
      url: { inline: true },
    },
  },
  {
    title: "skip-loader",
    input: "skip-loader/index.js",
    options: {
      use: ["loader"],
      loaders: [
        {
          name: "loader",
          test: /\.random$/,
          process: (): never => "lol" as never,
        },
      ],
    },
  },
  {
    title: "postcss-options",
    input: "postcss-options/index.js",
    options: {
      parser: "sugarss",
      plugins: ["autoprefixer", ["autoprefixer", { overrideBrowserslist: ["> 0%"] }]],
    },
  },
]);

validateMany("minimize", [
  {
    title: "inject",
    input: "simple/index.js",
    options: {
      minimize: true,
    },
  },
  {
    title: "extract",
    input: "simple/index.js",
    options: {
      minimize: true,
      mode: "extract",
    },
  },
  {
    title: "extract-sourcemap-true",
    input: "simple/index.js",
    options: {
      minimize: true,
      mode: "extract",
      sourceMap: true,
    },
  },
  {
    title: "extract-sourcemap-inline",
    input: "simple/index.js",
    options: {
      minimize: true,
      mode: "extract",
      sourceMap: "inline",
    },
  },
]);

validateMany("modules", [
  {
    title: "inject",
    input: "modules/index.js",
    options: { modules: true },
  },
  {
    title: "inject-fn",
    input: "modules/index.js",
    options: {
      mode: [
        "inject",
        (varname: string, id: unknown) =>
          `console.log(${varname}, ${JSON.stringify(typeof id === "string")})`,
      ],
      modules: true,
    },
  },
  {
    title: "inject-treeshakeable",
    input: "modules/index.js",
    options: { mode: ["inject", { treeshakeable: true }], modules: true },
  },
  {
    title: "inject-treeshakeable-keyword-fail",
    shouldFail: true,
    input: "keyword-fail/index.js",
    options: { mode: ["inject", { treeshakeable: true }], modules: true },
  },
  {
    title: "inject-treeshakeable-dts",
    input: "modules/index.js",
    options: { mode: ["inject", { treeshakeable: true }], modules: true, dts: true },
  },
  {
    title: "generate-scoped-name",
    input: "modules-duplication/index.js",
    options: { modules: { generateScopedName: (name: string) => `${name}hacked` } },
  },
  {
    title: "named-exports",
    input: "named-exports/index.js",
    options: { modules: true, namedExports: true },
  },
  {
    title: "named-exports-treeshakeable-fail",
    shouldFail: true,
    input: "named-exports/index.js",
    options: { mode: ["inject", { treeshakeable: true }], modules: true, namedExports: true },
  },
  {
    title: "named-exports-dts",
    input: "named-exports/index.js",
    options: { modules: true, namedExports: true, dts: true },
  },
  {
    title: "named-exports-custom-class-name",
    input: "named-exports/index.js",
    options: {
      modules: true,
      namedExports: (name: string) => `${name}hacked`,
    },
  },
  {
    title: "extract",
    input: "modules/index.js",
    options: { modules: true, mode: "extract" },
  },
  {
    title: "extract-sourcemap-true",
    input: "modules/index.js",
    options: { modules: true, mode: "extract", sourceMap: true },
  },
  {
    title: "extract-sourcemap-inline",
    input: "modules/index.js",
    options: { modules: true, mode: "extract", sourceMap: "inline" },
  },
  {
    title: "auto-modules",
    input: "auto-modules/index.js",
    options: { autoModules: true },
  },
  {
    title: "auto-modules-off",
    input: "auto-modules/index.js",
    options: { autoModules: false },
  },
  {
    title: "auto-modules-regexp",
    input: "auto-modules/index.js",
    options: { autoModules: /(?<!\.module\.)\.styl/ },
  },
  {
    title: "auto-modules-fn",
    input: "auto-modules/index.js",
    options: { autoModules: (id: string) => id.endsWith(".less") },
  },
  {
    title: "duplication",
    input: "modules-duplication/index.js",
    options: { modules: true, mode: "extract" },
  },
]);

validateMany("sourcemap", [
  {
    title: "true",
    input: "simple/index.js",
    options: { sourceMap: true },
  },
  {
    title: "no-content",
    input: "simple/index.js",
    options: { sourceMap: [true, { content: false }] },
  },
  {
    title: "transform",
    input: "simple/index.js",
    options: {
      sourceMap: [true, { transform: (m: { sources: string[] }) => (m.sources = ["virt"]) }],
    },
  },
  {
    title: "inline",
    input: "simple/index.js",
    options: { sourceMap: "inline" },
  },
  {
    title: "inline-no-content",
    input: "simple/index.js",
    options: { sourceMap: ["inline", { content: false }] },
  },
  {
    title: "inline-transform",
    input: "simple/index.js",
    options: {
      sourceMap: ["inline", { transform: (m: { sources: string[] }) => (m.sources = ["virt"]) }],
    },
  },
]);

validateMany("extract", [
  {
    title: "true",
    input: "simple/index.js",
    options: { mode: "extract" },
  },
  {
    title: "file",
    input: "simple/index.js",
    options: { mode: "extract" },
    outputOpts: { file: "result.js" },
  },
  {
    title: "preserve-modules",
    input: "simple/index.js",
    options: { mode: "extract" },
    outputOpts: { preserveModules: true },
  },
  {
    title: "absolute-path-fail",
    shouldFail: true,
    input: "simple/index.js",
    options: { mode: ["extract", fixture("dist/wrong.css")] },
  },
  {
    title: "relative-path-fail",
    shouldFail: true,
    input: "simple/index.js",
    options: { mode: ["extract", "../wrong.css"] },
  },
  {
    title: "custom-path",
    input: "simple/index.js",
    options: {
      mode: ["extract", "i/am/extracted.css"],
      sourceMap: true,
    },
  },
  {
    title: "sourcemap-true",
    input: "simple/index.js",
    options: { mode: "extract", sourceMap: true },
  },
  {
    title: "sourcemap-transform",
    input: "simple/index.js",
    options: {
      mode: "extract",
      sourceMap: [true, { transform: (m: { sources: string[] }) => (m.sources = ["virt"]) }],
    },
  },
  {
    title: "sourcemap-inline",
    input: "simple/index.js",
    options: { mode: "extract", sourceMap: "inline" },
  },
  {
    title: "sourcemap-inline-transform",
    input: "simple/index.js",
    options: {
      mode: "extract",
      sourceMap: ["inline", { transform: (m: { sources: string[] }) => (m.sources = ["virt"]) }],
    },
  },
  {
    title: "asset-file-names",
    input: "simple/index.js",
    outputOpts: {
      assetFileNames({ names }) {
        const p = "[name][extname]";
        if (!names[0]) return p;
        if (names[0].endsWith(".css")) return `css/${p}`;
        if (names[0].endsWith(".map")) return `map/${p}`;
        return p;
      },
    },
    options: { mode: "extract", sourceMap: true },
  },
]);

validateMany("inject", [
  {
    title: "top",
    input: "simple/index.js",
    options: {
      mode: ["inject", { prepend: true }],
    },
  },
  {
    title: "function",
    input: "simple/index.js",
    options: {
      mode: [
        "inject",
        (varname: string, id: string) =>
          `console.log(${varname},${JSON.stringify(humanlizePath(id))})`,
      ],
    },
  },
]);

validateMany("sass", [
  {
    title: "default",
    input: "sass/index.js",
  },
  {
    title: "use",
    input: "sass-use/index.js",
  },
  {
    title: "sourcemap",
    input: "sass/index.js",
    options: {
      sourceMap: true,
    },
  },
  {
    title: "modules",
    input: "sass-modules/index.js",
    options: {
      modules: true,
    },
  },
  {
    title: "importer",
    input: "sass-importer/index.js",
    options: {
      sass: {
        sync: false,
        importers: [
          {
            // eslint-disable-next-line @typescript-eslint/require-await
            async canonicalize(url: string) {
              return new URL(`virtual:${url}`);
            },
            // eslint-disable-next-line @typescript-eslint/require-await
            async load(canonicalUrl: URL) {
              return {
                syntax: "scss",
                contents:
                  canonicalUrl.toString() === "virtual:~modularvirtualimport"
                    ? ".modularvirtual{color:blue}"
                    : ".virtual{color:red}",
              };
            },
          },
        ],
      },
    },
  },
  {
    title: "importer-sync",
    input: "sass-importer/index.js",
    options: {
      sass: {
        sync: true,
        importers: [
          {
            canonicalize(url: string) {
              return new URL(`virtual:${url}`);
            },
            load(canonicalUrl: URL) {
              return {
                syntax: "scss",
                contents:
                  canonicalUrl.toString() === "virtual:~modularvirtualimport"
                    ? ".modularvirtual{color:blue}"
                    : ".virtual{color:red}",
              };
            },
          },
        ],
      },
    },
  },
]);

validateMany("less", [
  {
    title: "import",
    input: "less-import/index.js",
  },
  {
    title: "sourcemap",
    input: "less-import/index.js",
    options: { mode: "extract", sourceMap: true },
  },
  {
    title: "paths",
    input: "less-paths/index.js",
    options: { less: { paths: [fixture("less-paths/sub")] } },
  },
]);

validateMany("stylus", [
  {
    title: "import",
    input: "stylus-import/index.js",
  },
  {
    title: "sourcemap",
    input: "stylus-import/index.js",
    options: { mode: "extract", sourceMap: true },
  },
]);

validateMany("code-splitting", [
  {
    title: "true",
    input: "code-splitting/index.js",
    options: {
      mode: "extract",
      modules: true,
      sourceMap: true,
    },
  },
  {
    title: "single",
    input: "code-splitting/index.js",
    options: {
      mode: ["extract", "extracted.css"],
      modules: true,
      sourceMap: true,
    },
  },
  {
    title: "preserve-modules",
    input: "code-splitting/index.js",
    options: {
      mode: "extract",
      modules: true,
      sourceMap: true,
    },
    outputOpts: { preserveModules: true },
  },
  {
    title: "preserve-modules-single",
    input: "code-splitting/index.js",
    options: {
      mode: ["extract", "extracted.css"],
      modules: true,
      sourceMap: true,
    },
    outputOpts: { preserveModules: true },
  },
  {
    title: "preserve-modules-multi-entry",
    input: ["code-splitting/index.js", "code-splitting/indextwo.js"],
    options: {
      mode: "extract",
      modules: true,
      sourceMap: true,
    },
    outputOpts: { preserveModules: true },
  },
  {
    title: "multi-entry",
    input: ["code-splitting/index.js", "code-splitting/indextwo.js"],
    options: {
      mode: "extract",
      modules: true,
      sourceMap: true,
    },
  },
  {
    title: "multi-entry-single",
    input: ["code-splitting/index.js", "code-splitting/indextwo.js"],
    options: {
      mode: ["extract", "extracted.css"],
      modules: true,
      sourceMap: true,
    },
  },
  {
    title: "manual-chunks",
    input: ["code-splitting/index.js", "code-splitting/indextwo.js"],
    options: {
      mode: "extract",
      modules: true,
      sourceMap: true,
    },
    outputOpts: {
      manualChunks(id) {
        if (id.includes("third")) return "thirds";
        if (id.includes("fourth")) return "fourts";
        if (id.includes("nondynamic")) return "nondynamics";
        return;
      },
    },
  },
  {
    title: "manual-chunks-only",
    input: ["code-splitting/index.js", "code-splitting/indextwo.js"],
    options: {
      mode: "extract",
      modules: true,
      sourceMap: true,
    },
    outputOpts: {
      manualChunks(id) {
        if (id.includes("third")) return "thirds";
        if (id.includes("fourth")) return "fourts";
        if (id.includes("nondynamic")) return "nondynamics";
        return "general";
      },
    },
  },
  {
    title: "manual-chunks-single",
    input: ["code-splitting/index.js", "code-splitting/indextwo.js"],
    options: {
      mode: ["extract", "extracted.css"],
      modules: true,
      sourceMap: true,
    },
    outputOpts: {
      manualChunks(id) {
        if (id.includes("third")) return "thirds";
        if (id.includes("fourth")) return "fourts";
        if (id.includes("nondynamic")) return "nondynamics";
        return;
      },
    },
  },
  {
    title: "manual-chunks-only-single",
    input: ["code-splitting/index.js", "code-splitting/indextwo.js"],
    options: {
      mode: ["extract", "extracted.css"],
      modules: true,
      sourceMap: true,
    },
    outputOpts: {
      manualChunks(id) {
        if (id.includes("third")) return "thirds";
        if (id.includes("fourth")) return "fourts";
        if (id.includes("nondynamic")) return "nondynamics";
        return "general";
      },
    },
  },
]);

validateMany("emit", [
  {
    title: "true",
    input: "emit/index.js",
    plugins: [
      styles({ mode: "emit", plugins: [["autoprefixer", { overrideBrowserslist: ["> 0%"] }]] }),
      litCss(),
    ],
  },
  {
    title: "sourcemap",
    input: "emit/index.js",
    plugins: [styles({ mode: "emit", sourceMap: true }), litCss()],
  },
  {
    title: "sourcemap-transform",
    input: "emit/index.js",
    plugins: [
      styles({ mode: "emit", sourceMap: [true, { transform: m => (m.sources = ["virt"]) }] }),
      litCss(),
    ],
  },
]);

test("on-extract-fn", async () => {
  const res = await write({
    input: "simple/index.js",
    outDir: "on-extract-fn",
    options: {
      mode: "extract",
      onExtract(): boolean {
        return false;
      },
    },
  });
  for (const f of res.js()) expect(f).toMatchSnapshot("js");
  expect(res.isMap()).toBeFalsy();
  expect(res.isCss()).toBeFalsy();
});

test("nested", async () => {
  const outDir = fixture("dist/nested");
  const bundle = await rollup({
    input: fixture("simple/index.js"),
    plugins: [styles({ mode: "extract", sourceMap: true })],
  });
  await bundle.write({ dir: outDir, assetFileNames: "this/is/nested/[name][extname]" });
  const outMap = `${outDir}/this/is/nested/index.css.map`;
  expect(fs.existsSync(outMap)).toBeTruthy();
  const map = JSON.parse(fs.readFileSync(outMap, "utf8")) as RawSourceMap;
  const inSource = `${outDir}/this/is/nested/${map.sources[0]}`;
  expect(fs.existsSync(inSource)).toBeTruthy();
  const source = fs.readFileSync(inSource, "utf8");
  expect(map.sourcesContent?.[0]).toBe(source);
});

test("augment-chunk-hash", async () => {
  const outDir = fixture("dist/augment-chunk-hash");
  const cssFiles = ["simple/foo.css", "simple/bar.css", "simple/foo.css"];

  const outputFiles: string[] = [];
  for await (const file of cssFiles) {
    const bundle = await rollup({
      input: fixture(file),
      plugins: [styles({ mode: "extract", sourceMap: "inline" })],
    });
    const { output } = await bundle.write({
      dir: outDir,
      entryFileNames: `[name].[hash].js`,
    });
    outputFiles.push(output[0].fileName);
  }

  const [foo1, bar, foo2] = outputFiles;

  const foo1Hash = foo1.split(".", 2)[1];
  const foo2Hash = foo2.split(".", 2)[1];
  const barHash = bar.split(".", 2)[1];

  // Verify that [hash] part of the filenames is truthy
  expect(foo1Hash).toBeTruthy();
  expect(foo2Hash).toBeTruthy();
  expect(barHash).toBeTruthy();

  // Verify that the `foo` have the same filename and hash
  expect(foo1).toEqual(foo2);
  expect(foo1Hash).toEqual(foo2Hash);

  // Verify that `foo` and `bar` have different filename and hash
  expect(bar).not.toEqual(foo1);
  expect(bar).not.toEqual(foo2);
  expect(barHash).not.toEqual(foo1Hash);
  expect(barHash).not.toEqual(foo2Hash);
});

import fs from "node:fs";
import path from "node:path";
import { Plugin, rollup, InputOptions, OutputOptions } from "rollup";

import styles from "../../src";
import { Options } from "../../src/types";
import { inferModeOption, inferSourceMapOption } from "../../src/utils/options";
import { fileURLToPath } from "url";

import { test, expect, describe } from "@jest/globals";

const baseDir = path.dirname(fileURLToPath(import.meta.url));

export interface WriteData {
  input: string | string[];
  title?: string;
  outDir?: string;
  options?: Options;
  plugins?: Plugin[];
  inputOpts?: InputOptions;
  outputOpts?: OutputOptions;
}

export interface WriteResult {
  js: () => string[];
  css: () => string[];
  isCss: () => boolean;
  map: () => string[];
  isMap: () => boolean;
  isFile: (file: string) => boolean;
}

function pathExistsAll(files: string[]): boolean {
  if (files.length === 0) return false;
  for (const file of files) {
    const exists = fs.existsSync(file);
    if (!exists) return false;
  }
  return true;
}

export const fixture = (...args: string[]): string =>
  path.normalize(path.join(baseDir, "..", "fixtures", ...args));

export async function write(data: WriteData): Promise<WriteResult> {
  const outDir = fixture("dist", data.outDir ?? data.title ?? "");
  const input = Array.isArray(data.input) ? data.input.map(i => fixture(i)) : fixture(data.input);

  const bundle = await rollup({
    ...data.inputOpts,
    input,
    plugins: data.plugins ?? [styles(data.options)],
    onwarn: (warning, warn) => {
      if (warning.code === "EMPTY_BUNDLE") return;
      if (warning.exporter === "lit") return;
      if (/Exported `\S+` as `\S+` in \S+/.test(warning.message)) return;
      warn(warning);
    },
  });

  const { output } = await bundle.write({
    ...data.outputOpts,
    dir: data.outputOpts?.file ? undefined : outDir,
    file: data.outputOpts?.file && path.join(outDir, data.outputOpts.file),
  });

  const js = output
    .filter(f => f.type === "chunk")
    .map(f => path.join(outDir, f.fileName))
    .sort();

  const css = output
    .filter(f => f.type === "asset" && f.fileName.endsWith(".css"))
    .map(f => path.join(outDir, f.fileName))
    .sort();

  const map = output
    .filter(f => f.type === "asset" && f.fileName.endsWith(".css.map"))
    .map(f => path.join(outDir, f.fileName))
    .sort();

  const res: WriteResult = {
    js: () => js.map(f => fs.readFileSync(f, "utf8")),
    css: () => css.map(f => fs.readFileSync(f, "utf8")),
    isCss: () => pathExistsAll(css),
    map: () => map.map(f => fs.readFileSync(f, "utf8")),
    isMap: () => pathExistsAll(map),
    isFile: file => fs.existsSync(path.join(outDir, file)),
  };

  return res;
}

export interface TestData extends WriteData {
  title: string;
  files?: string[];
  shouldFail?: boolean;
}

export function validate(data: TestData): void {
  const options = data.options ?? {};
  test(data.title, async () => {
    if (data.shouldFail) {
      await expect(write(data)).rejects.toThrowErrorMatchingSnapshot();
      return;
    }

    const res = await write(data);

    for (const f of res.js()) expect(f).toMatchSnapshot("js");

    const mode = inferModeOption(options.mode);
    if (mode.extract) {
      expect(res.isCss()).toBeTruthy();
      for (const f of res.css()) expect(f).toMatchSnapshot("css");
    }

    const sourceMap = inferSourceMapOption(options.sourceMap);
    if (sourceMap && !sourceMap.inline) {
      expect(res.isMap()).toBe(Boolean(mode.extract));
      for (const f of res.map()) expect(f).toMatchSnapshot("map");
    } else {
      expect(res.isMap()).toBeFalsy();
    }

    for (const f of data.files ?? []) expect(res.isFile(f)).toBeTruthy();
  });
}

export function validateMany(groupName: string, testDatas: TestData[]): void {
  describe(groupName, () => {
    for (const testData of testDatas) {
      validate({ ...testData, outDir: path.join(groupName, testData.title) });
    }
  });
}

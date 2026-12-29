import assert from "node:assert/strict";
import { test } from "node:test";
import { languageOf, languagesFromTree, type TreeEntry } from "./repo-languages";

const file = (path: string, size: number): TreeEntry => ({ path, type: "blob", size });

test("only TypeScript files give 100% TypeScript", () => {
  assert.deepEqual(languagesFromTree([file("src/a.ts", 300), file("src/app/page.tsx", 700)]), [
    { name: "TypeScript", percent: 100 },
  ]);
});

test("a mix gives the right percentages, largest first", () => {
  const tree = [file("web/app.tsx", 6000), file("api/main.py", 3000), file("web/site.css", 900), file("Dockerfile", 100)];
  assert.deepEqual(languagesFromTree(tree), [
    { name: "TypeScript", percent: 60 },
    { name: "Python", percent: 30 },
    { name: "CSS", percent: 9 },
    { name: "Dockerfile", percent: 1 },
  ]);
});

test("skipped paths are not counted", () => {
  const tree = [
    file("src/index.ts", 1000),
    file("node_modules/lib/index.js", 90_000),
    file("dist/bundle.js", 50_000),
    file("build/out.js", 50_000),
    file(".next/server/app.js", 50_000),
    file("vendor/pkg/a.php", 50_000),
    file("src/jquery.min.js", 80_000),
    file("package-lock.json", 400_000),
    file("src/types.d.ts", 5000),
  ];
  assert.deepEqual(languagesFromTree(tree), [{ name: "TypeScript", percent: 100 }]);
});

test("an unknown extension, an image and a folder are ignored", () => {
  const tree = [
    file("src/main.go", 500),
    file("docs/guide.md", 9000),
    file("logo.png", 70_000),
    file("data.xyz", 3000),
    file("LICENSE", 1000),
    { path: "src", type: "tree" },
  ];
  assert.deepEqual(languagesFromTree(tree), [{ name: "Go", percent: 100 }]);
});

test("an empty tree, or one with nothing countable, gives an empty list", () => {
  assert.deepEqual(languagesFromTree([]), []);
  assert.deepEqual(languagesFromTree([file("README.md", 100), file("empty.ts", 0)]), []);
});

test("a language whose files were removed does not appear", () => {
  const names = languagesFromTree([file("src/a.ts", 10), file("src/b.tsx", 10)]).map((l) => l.name);
  assert.ok(!names.includes("Python") && !names.includes("Dockerfile"));
});

test("file names map to languages", () => {
  assert.equal(languageOf("a/b/Dockerfile"), "Dockerfile");
  assert.equal(languageOf("Dockerfile.prod"), "Dockerfile");
  assert.equal(languageOf("x.MJS"), "JavaScript");
  assert.equal(languageOf("style.scss"), "SCSS");
  assert.equal(languageOf(".gitignore"), null);
  assert.equal(languageOf("Makefile"), null);
});

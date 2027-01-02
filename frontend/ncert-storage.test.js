import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";

const reader = readFileSync(new URL("./ncert-storage.js", import.meta.url), "utf8");

describe("NCERT in-app PDF reader", () => {
  it("uses the signed URL first and falls back to Supabase Storage download", () => {
    expect(reader).toMatch(/createSignedUrl\(filename,3600\)/);
    expect(reader).toMatch(/bucket\.download\(filename\)/);
    expect(reader).toMatch(/return \{data:bytes\}/);
  });

  it("validates downloaded PDF bytes before passing them to PDF.js", () => {
    expect(reader).toMatch(/new TextDecoder\(\)\.decode\(bytes\.subarray\(0,8\)\)/);
    expect(reader).toMatch(/getDocument\(\{data:source\.data,isEvalSupported:false\}\)/);
  });

  it("keeps opening and downloading inside the app without redirecting students", () => {
    expect(reader).toMatch(/loadPdfDocument\(source,pdfjs\)/);
    expect(reader).toMatch(/const source=await getPdfSource\(\)/);
    expect(reader).not.toMatch(/window\.open\(/);
    expect(reader).not.toMatch(/target\s*=\s*["']_blank["']/);
  });

  it("mounts the NCERT PDF library only in the dedicated NCERT tab", () => {
    expect(reader).toMatch(/if\(ncert&&ncertSelect&&chapterList\)createReader\(chapterList\.parentElement,ncertSelect/);
    expect(reader).not.toMatch(/createReader\(learningList\.parentElement/);
    expect(reader).not.toMatch(/Learning Hub · Chapter PDF Reader/);
  });
});

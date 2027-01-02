import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";

const reader = readFileSync(new URL("./ncert-storage.js", import.meta.url), "utf8");

describe("NCERT in-app PDF reader", () => {
  it("uses authenticated Storage download first and signed URL as a fallback", () => {
    expect(reader).toMatch(/createSignedUrl\(filename,3600\)/);
    expect(reader).toMatch(/bucket\.download\(filename\)/);
    expect(reader.indexOf("bucket.download")).toBeLessThan(reader.indexOf("bucket.createSignedUrl"));
    expect(reader).toMatch(/return \{data:bytes\}/);
  });

  it("validates downloaded PDF bytes before passing them to PDF.js", () => {
    expect(reader).toMatch(/new TextDecoder\(\)\.decode\(bytes\.subarray\(0,1024\)\)/);
    expect(reader).toMatch(/getDocument\(\{data:source\.data,isEvalSupported:false,disableFontFace:false,stopAtErrors:false\}\)/);
  });

  it("supports multiple PDF.js CDNs and resilient mobile-compatible parsing", () => {
    expect(reader).toContain("unpkg.com/pdfjs-dist@4.10.38/build/pdf.mjs");
    expect(reader).toContain("disableFontFace:false");
    expect(reader).toContain("stopAtErrors:false");
  });

  it("keeps opening and downloading inside the app without redirecting students", () => {
    expect(reader).toMatch(/loadPdfDocument\(source,pdfjs\)/);
    expect(reader).toContain("ne-pdf-native-frame");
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

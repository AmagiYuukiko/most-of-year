// Embed a stable copy for every export, even if the first PNG was already downloaded.
let loaded: Promise<string> | undefined;
async function collectFonts() {
  const rules = Array.from(document.styleSheets)
    .flatMap((sheet) => {
      try {
        return Array.from(sheet.cssRules);
      } catch {
        return [];
      }
    })
    .filter((rule): rule is CSSFontFaceRule => rule instanceof CSSFontFaceRule);
  const fonts = await Promise.all(
    rules.map(async (rule) => {
      const name = rule.style.fontFamily.replace(/["']/g, '');
      if (!['Archivo Black', 'Noto Sans SC'].includes(name)) return '';
      const path = rule.style.getPropertyValue('src').match(/url\(["']?([^"')]+\.woff2)/)?.[1];
      if (!path) return '';
      const url = new URL(path, rule.parentStyleSheet?.href || location.href);
      if (url.origin !== location.origin) return '';
      const response = await fetch(url);
      if (!response.ok) throw Error();
      const data = await response.blob();
      const encoded = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = reject;
        reader.readAsDataURL(data);
      });
      const range = rule.style.getPropertyValue('unicode-range');
      return (
        '@font-face{font-family:"' +
        name +
        '";font-weight:' +
        rule.style.fontWeight +
        ';src:url(' +
        encoded +
        ') format("woff2");' +
        (range ? 'unicode-range:' + range + ';' : '') +
        '}'
      );
    }),
  );
  return fonts.join('\n');
}
export async function printFonts() {
  try {
    const cssText = await (loaded ??= collectFonts());
    if (cssText) return { cssText };
  } catch {
    loaded = undefined;
  }
  return { preferredFormat: 'woff2' };
}

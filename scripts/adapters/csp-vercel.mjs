// Enveloppe l'adaptateur fourni par Vercel afin de relever les scripts en ligne après son
// `modifyConfig`, mais avant que son `onBuildComplete` ne transforme et consomme les sorties Next.
import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';

const upstreamPath = process.env.H237_UPSTREAM_ADAPTER;
const capturePath = process.env.H237_CSP_CAPTURE_PATH;
if (!upstreamPath || !capturePath) {
  throw new Error('Adaptateur CSP : chemins amont ou de capture absents.');
}

const specifier = upstreamPath.startsWith('/') ? pathToFileURL(upstreamPath).href : upstreamPath;
const upstreamModule = await import(specifier);
const upstream = upstreamModule.default ?? upstreamModule;
const inlineScript = /<script\b(?![^>]*\bsrc=)(?![^>]*\bapplication\/ld\+json)[^>]*>([\s\S]*?)<\/script>/g;

function htmlFilesBelow(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return htmlFilesBelow(path);
    return entry.name.endsWith('.html') ? [path] : [];
  });
}

function hashesFromOutputs(outputs, distDir) {
  const htmlFiles = new Set(
    outputs.staticFiles
      .map(({ filePath }) => filePath)
      .concat(outputs.prerenders.map(({ fallback }) => fallback?.filePath))
      .filter((filePath) => filePath?.endsWith('.html'))
      .concat(htmlFilesBelow(distDir)),
  );
  const hashes = new Set();
  for (const file of htmlFiles) {
    for (const [, body] of readFileSync(file, 'utf8').matchAll(inlineScript)) {
      if (body) hashes.add(`'sha256-${createHash('sha256').update(body).digest('base64')}'`);
    }
  }
  return [...hashes].sort();
}

const adaptateur = {
  name: `Horizon 237 CSP + ${upstream.name ?? 'Vercel'}`,
  modifyConfig: upstream.modifyConfig?.bind(upstream),
  async onBuildComplete(context) {
    const hashes = hashesFromOutputs(context.outputs, context.distDir);
    mkdirSync(dirname(capturePath), { recursive: true });
    writeFileSync(capturePath, `${JSON.stringify(hashes, null, 2)}\n`);
    await upstream.onBuildComplete?.call(upstream, context);
  },
};

export default adaptateur;

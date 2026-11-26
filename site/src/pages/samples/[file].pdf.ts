/**
 * The sample papers as PDF files, written when the site is built (HOME2, H-1 point 4): /samples/dscr-statement.pdf and
 * the others, each the tool's own document for its fictional case (home/samples.ts), by the same writer as a download.
 */
import type { APIRoute, GetStaticPaths } from 'astro';
import { pdfOf } from '../../doc/pdf';
import { samples, type Sample } from '../../home/samples';

export const getStaticPaths = (() => Object.values(samples()).map((s) => ({ params: { file: s.file }, props: { s } }))) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) =>
  new Response(pdfOf((props as { s: Sample }).s.doc, new Date()), { headers: { 'Content-Type': 'application/pdf' } });

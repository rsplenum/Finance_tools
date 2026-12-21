/**
 * The sample project report's pages as pictures (B1-5): the pages /samples/project-report/ shows, drawn by pdf.js from the
 * very PDF it offers (home/pictures.ts), at a phone's width and twice it: /samples/project-report/<file>-p<page>-<width>.webp.
 */
import type { APIRoute, GetStaticPaths } from 'astro';
import { pdfOf } from '../../../doc/pdf';
import { picture } from '../../../home/pictures';
import { PAGE_WIDTHS, reportSample } from '../../../guide/samples';

export const getStaticPaths = (() => reportSample().paper.shown.flatMap((s) =>
  PAGE_WIDTHS.map((width) => ({ params: { pic: `${s.stem}-${width}` }, props: { page: s.page, width } })))) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) => {
  const { page, width } = props as { page: number; width: number };
  return new Response(await picture(pdfOf(reportSample().doc, new Date()), { page }, width, 78), { headers: { 'Content-Type': 'image/webp' } });
};

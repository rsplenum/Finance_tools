/**
 * The sample CMA data's pages as pictures (B1-5): the first page of each part, drawn by pdf.js from the very PDF
 * /samples/cma-data/ offers (home/pictures.ts), at a phone's width and twice it: /samples/cma-data/<file>-p<page>-<width>.webp.
 */
import type { APIRoute, GetStaticPaths } from 'astro';
import { pdfOf } from '../../../doc/pdf';
import { picture } from '../../../home/pictures';
import { PAGE_WIDTHS, cmaSample } from '../../../guide/samples';

export const getStaticPaths = (async () => (await cmaSample()).paper.shown.flatMap((s) =>
  PAGE_WIDTHS.map((width) => ({ params: { pic: `${s.stem}-${width}` }, props: { page: s.page, width } })))) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) => {
  const { page, width } = props as { page: number; width: number };
  return new Response(await picture(pdfOf((await cmaSample()).doc, new Date()), { page }, width, 78), { headers: { 'Content-Type': 'image/webp' } });
};

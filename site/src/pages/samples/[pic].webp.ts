/**
 * Pictures of the sample papers' pages, drawn when the site is built (HOME2, home/pictures.ts): each sample's first page
 * for the stage, and the page its row shows (found by its heading, home/samples.ts), at two widths.
 */
import type { APIRoute, GetStaticPaths } from 'astro';
import { pdfOf } from '../../doc/pdf';
import { samples, type Sample } from '../../home/samples';
import { picture, WIDTHS, type Which } from '../../home/pictures';

interface Props { s: Sample; which: Which; width: number }

export const getStaticPaths = (() => Object.values(samples()).flatMap((s) =>
  (['first', ...(s.inside ? ['inside'] : [])] as Which[]).flatMap((which) =>
    WIDTHS.map((width) => ({ params: { pic: `${s.file}-${which}-${width}` }, props: { s, which, width } }))))) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) => {
  const { s, which, width } = props as Props;
  const at = which === 'first' || !s.inside ? { page: 1 } : { heading: s.inside.heading };
  return new Response(await picture(pdfOf(s.doc, new Date()), at, width), { headers: { 'Content-Type': 'image/webp' } });
};

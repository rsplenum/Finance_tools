/**
 * Pictures of the sample papers' pages, drawn when the site is built (HOME2, home/pictures.ts): each sample's first page
 * for the stage, and the page its row shows (found by its heading, home/samples.ts), at two widths; and, for the four
 * papers on the stage (HERO2's fan, retired by HOME1; the pages are still served), the next pages fanned behind the first, at one small width.
 */
import type { APIRoute, GetStaticPaths } from 'astro';
import { pdfOf } from '../../doc/pdf';
import { FAN, samples, type Sample } from '../../home/samples';
import { BACK, picture, WIDTHS, type Which } from '../../home/pictures';

type Props = { s: Sample; which: Which; width: number } | { s: Sample; page: number };

export const getStaticPaths = (() => {
  const S = samples();
  return [
    ...Object.values(S).flatMap((s) =>
      (['first', ...(s.inside ? ['inside'] : [])] as Which[]).flatMap((which) =>
        WIDTHS.map((width) => ({ params: { pic: `${s.file}-${which}-${width}` }, props: { s, which, width } as Props })))),
    ...FAN.flatMap((id) => BACK.pages.map((page) => ({ params: { pic: `${S[id].file}-p${page}-${BACK.width}` }, props: { s: S[id], page } as Props }))),
  ];
}) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) => {
  const p = props as Props;
  const bytes = pdfOf(p.s.doc, new Date());
  const out = 'page' in p
    ? await picture(bytes, { page: p.page }, BACK.width, BACK.quality)
    : await picture(bytes, p.which === 'first' || !p.s.inside ? { page: 1 } : { heading: p.s.inside.heading }, p.width);
  return new Response(out, { headers: { 'Content-Type': 'image/webp' } });
};

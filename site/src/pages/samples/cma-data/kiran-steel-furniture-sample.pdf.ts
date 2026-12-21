/**
 * /samples/cma-data/kiran-steel-furniture-sample.pdf (B1-5): the sample CMA data, the CMA page's own PDF for case K,
 * marked as a worked example on every page, written when the site is built (guide/samples.ts).
 */
import type { APIRoute } from 'astro';
import { pdfOf } from '../../../doc/pdf';
import { cmaSample } from '../../../guide/samples';

export const GET: APIRoute = async () => new Response(pdfOf((await cmaSample()).doc, new Date()), { headers: { 'Content-Type': 'application/pdf' } });

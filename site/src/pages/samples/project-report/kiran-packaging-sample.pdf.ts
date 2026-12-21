/**
 * /samples/project-report/kiran-packaging-sample.pdf (B1-5): the sample project report, the project report's own PDF for
 * Kiran Packaging, marked as a worked example on every page, written when the site is built (guide/samples.ts).
 */
import type { APIRoute } from 'astro';
import { pdfOf } from '../../../doc/pdf';
import { reportSample } from '../../../guide/samples';

export const GET: APIRoute = () => new Response(pdfOf(reportSample().doc, new Date()), { headers: { 'Content-Type': 'application/pdf' } });

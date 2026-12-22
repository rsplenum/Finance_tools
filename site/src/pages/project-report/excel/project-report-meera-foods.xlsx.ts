/**
 * The workbook /project-report/excel/ offers, written when the site is built: the project report page's own Excel copy of
 * its worked example, Meera Foods (guide/report-excel.ts), by the same writer as the page's download, marked as the example
 * as the page marks it, the engine’s figures as numbers, the only formulas checks of them (D-DOC-40).
 */
import type { APIRoute } from 'astro';
import { xlsxOf } from '../../../doc/xlsx';
import { reportExcel } from '../../../guide/report-excel';

export const GET: APIRoute = () =>
  new Response(xlsxOf(reportExcel().doc, new Date()), { headers: { 'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' } });

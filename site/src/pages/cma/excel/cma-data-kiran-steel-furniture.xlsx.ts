/**
 * The workbook /cma/excel/ offers, written when the site is built: the CMA page's own Excel copy of case K, Kiran Steel
 * Furniture (guide/cma-excel.ts), by the same writer as the page's download, numbers only (D-DOC-21).
 */
import type { APIRoute } from 'astro';
import { xlsxOf } from '../../../doc/xlsx';
import { cmaExcel } from '../../../guide/cma-excel';

export const GET: APIRoute = () =>
  new Response(xlsxOf(cmaExcel().doc, new Date()), { headers: { 'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' } });

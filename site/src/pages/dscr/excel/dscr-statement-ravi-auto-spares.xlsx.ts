/** The DSCR page's own Excel copy of Ravi Auto Spares, marked as the worked example (guide/dscr-excel.ts, B1-4). */
import type { APIRoute } from 'astro';
import { xlsxOf } from '../../../doc/xlsx';
import { dscrExcel } from '../../../guide/dscr-excel';

export const GET: APIRoute = () => new Response(xlsxOf(dscrExcel().doc, new Date()), { headers: { 'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' } });

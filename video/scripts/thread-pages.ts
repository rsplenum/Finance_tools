/* The report the film holds up: the tool's own PDF of the film's case, mended (60 months), with every particular a cover asks for. An invented enterprise, in an issued sample.
   Run: node scripts/thread-pages.mjs (writes public/thread/p-01.jpg onwards; stops if the paper is provisional or is not fourteen pages). */
import { pdfOf } from '../../site/src/doc/pdf';
import { reportDoc } from '../../site/src/report/document';
import { preview, type ReportState } from '../../site/src/report/model';
import { state } from './thread-case';

const s: ReportState = { ...state('60'), doc: { name: 'Tripadi Uniforms', activity: 'Stitching school uniforms', address: 'Example Nagar, Nashik', lender: '', preparedBy: 'Meera Tripadi, proprietor' } }, day = '2027-01-02';
process.stdout.write(Buffer.from(pdfOf(reportDoc(s, preview(s), day)!, new Date(`${day}T10:00:00`))));

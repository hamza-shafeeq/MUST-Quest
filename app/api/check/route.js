import Papa from 'papaparse';
import { analyze } from '../../../lib/checker.mjs';
import { addAiWording } from '../../../lib/explain.mjs';

export async function POST(request) {
  const form = await request.formData();
  const file = form.get('file');
  if (!file || typeof file === 'string') {
    return Response.json({ error: 'Attach a CSV file.' }, { status: 400 });
  }
  const { data } = Papa.parse(await file.text(), { header: true, skipEmptyLines: true });
  const result = analyze(data);
  if (result.error) return Response.json(result, { status: 400 });

  const ai = await addAiWording(result.flags);
  return Response.json({ ...result, flags: ai.flags, aiNote: ai.note });
}

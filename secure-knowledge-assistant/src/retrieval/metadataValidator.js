const ALLOWED_TEAMS = ['all', 'hr', 'finance'];

export function validateMetadata(metadata, fileName) {
  const requiredFields = [
    'title',
    'doc_id',
    'team',
    'date',
    'version',
    'status',
  ];

  for (const field of requiredFields) {
    if (
      metadata[field] === undefined ||
      metadata[field] === null ||
      metadata[field] === ''
    ) {
      throw new Error(`Missing metadata field: ${field} in ${fileName}`);
    }
  }

  const team = String(metadata.team).trim().toLowerCase();

  if (!ALLOWED_TEAMS.includes(team)) {
    throw new Error(`Invalid team in ${fileName}`);
  }

  const date = new Date(metadata.date);

  if (Number.isNaN(date.getTime())) {
    throw new Error(`Invalid date in ${fileName}`);
  }

  const status = String(metadata.status).trim().toLowerCase();

  if (status !== 'current' && !status.startsWith('superseded by version ')) {
    throw new Error(`Invalid status in ${fileName}`);
  }

  return {
    title: String(metadata.title),
    doc_id: String(metadata.doc_id),
    team,
    date: date.toISOString().split('T')[0],
    version: String(metadata.version),
    status,
    isCurrent: status === 'current',
  };
}

// Cached versions of the old form use their built-in direct-email fallback.
export default function contactRetired(_request, response) {
  response.setHeader('Cache-Control', 'no-store');
  return response.status(410).json({success:false});
}

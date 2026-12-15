// "Try a sample": loads the Slug Crossing logo from public/samples, so the tool
// can be tried without your own files.
export async function makeSampleImage(): Promise<File> {
  const res = await fetch(`${import.meta.env.BASE_URL}samples/slugs_logo.png`)
  if (!res.ok) throw new Error('Couldn’t load the sample.')
  return new File([await res.blob()], 'slugs_logo.png', { type: 'image/png' })
}

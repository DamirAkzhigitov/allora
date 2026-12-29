/*
 * OWNER DETAILS: fill in here, and only here.
 *
 * The About page leaves out every part that is empty, so visitors never see a
 * placeholder. Put only details that may be public.
 *
 * photo is the address of a file in public/, for example '/founder.webp'.
 * In cloudflare.config.ts, add that file to runWorkerFirst with a leading "!".
 */
export type OwnerDetails = {
  founderName: string
  background: string
  photo: string
  city: string
  phone: string
  partnersEmail: string
}

export const owner: OwnerDetails = {
  founderName: '',
  background: '',
  photo: '',
  city: '',
  phone: '',
  partnersEmail: ''
}

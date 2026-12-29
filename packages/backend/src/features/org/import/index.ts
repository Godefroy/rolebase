import { TalkspiritImporter } from './talkspirit/TalkspiritImporter'

const talkspirit = (userId: string) => new TalkspiritImporter(userId)

export const importers = {
  Talkspirit: talkspirit,
  // Former name, still sent by webapps loaded before the renaming
  Holaspirit: talkspirit,
}

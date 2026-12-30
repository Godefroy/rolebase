export interface ImportFile {
  // Name of the file on the disk of the user
  name: string
  data: Buffer
}

export abstract class Importer {
  constructor(protected userId: string) {}

  // Create an organization from the files of an export, with texts written in
  // the given language, and return its id
  abstract importFiles(files: ImportFile[], lang: string): Promise<string>
}

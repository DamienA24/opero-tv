export class FormationError extends Error {
  constructor(message: string, public originalError?: unknown) {
    super(message);
    this.name = "FormationError";
  }
}

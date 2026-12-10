// The error for a change that can't be applied. Already built: don't change this file.

/** A change in a batch is malformed. The whole batch is refused and nothing in it is applied. */
export class ChangeError extends Error {
  constructor(
    /** The lsn of the bad change, as it was given (it may itself be the problem). */
    readonly lsn: unknown,
    message: string,
  ) {
    super(message);
    this.name = "ChangeError";
  }
}

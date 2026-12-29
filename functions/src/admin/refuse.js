// A refusal HQ shows as it is: a code it knows and one Korean sentence.
export class Refusal extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}
export const no = (code, message) => { throw new Refusal(code, message); };

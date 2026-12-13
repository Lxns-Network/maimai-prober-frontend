import { createParser } from "nuqs";

export const parseAsPage = createParser({
  parse(value) {
    const page = Number(value);
    return Number.isInteger(page) && page > 0 ? page : null;
  },
  serialize: String,
}).withDefault(1);

export const parseAsFlag = createParser({
  parse: (value) => value === "1",
  serialize: (value) => (value ? "1" : "0"),
}).withDefault(false);

export const parseAsSearch = createParser({
  parse: (value) => value,
  serialize: (value) => value.trim(),
  eq: (a, b) => a.trim() === b.trim(),
}).withDefault("");

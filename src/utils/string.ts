export const titleCase = (value: string) =>
  value
    .toLowerCase()
    .split(" ")
    .map((token) => token.charAt(0).toUpperCase() + token.slice(1))
    .join(" ");


